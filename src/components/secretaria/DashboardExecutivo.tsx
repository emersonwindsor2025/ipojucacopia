import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users, Briefcase, Building2, Handshake, TrendingUp, TrendingDown,
  AlertTriangle, CheckCircle2, Clock, Target, MapPin, Sparkles, Tag,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { subDays, format, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

const COLORS = ["#1A5276", "#E67E22", "#0E6655", "#9B59B6", "#C0392B", "#16A085"];

function KpiCard({
  icon: Icon, label, value, delta, hint, accent = "primary",
}: {
  icon: any; label: string; value: string | number; delta?: number; hint?: string; accent?: string;
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
          <Icon className={`h-4 w-4 text-${accent}`} />
        </div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {typeof delta === "number" && (
            <span className={`flex items-center gap-1 font-medium ${positive ? "text-emerald-600" : "text-red-600"}`}>
              {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(delta).toFixed(0)}%
            </span>
          )}
          {hint && <span>{hint}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardExecutivo() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-executivo"],
    queryFn: async () => {
      const [candidatos, vagas, candidaturas, empresas, programas, inscricoes, leads] = await Promise.all([
        supabase.from("candidatos").select("id,status,criado_em,geo_status,matriculado,interesse_curso,cbo_codigo"),
        supabase.from("vagas").select("id,status,criado_em,empresa_id"),
        supabase.from("candidaturas").select("id,etapa,resultado,criado_em,vaga_id"),
        supabase.from("empresas").select("id,porte,setor,pct_preenchimento,criado_em"),
        supabase.from("programas").select("id,status,nome"),
        supabase.from("inscricoes_programas").select("id,status,criado_em"),
        supabase.from("leads_investimento").select("id,status,potencial_empregos,investimento_estimado_faixa,criado_em"),
      ]);
      return {
        candidatos: candidatos.data ?? [],
        vagas: vagas.data ?? [],
        candidaturas: candidaturas.data ?? [],
        empresas: empresas.data ?? [],
        programas: programas.data ?? [],
        inscricoes: inscricoes.data ?? [],
        leads: leads.data ?? [],
      };
    },
    refetchInterval: 60_000,
  });

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  const { candidatos, vagas, candidaturas, empresas, programas, inscricoes, leads } = data;

  // KPIs
  const totalCandidatos = candidatos.filter((c) => c.status === "ativo").length;
  const totalEmpresas = empresas.length;
  const vagasAbertas = vagas.filter((v) => v.status === "aberta").length;
  const programasAtivos = programas.filter((p) => p.status === "ativo").length;
  const contratados = candidaturas.filter((c) => c.resultado === "contratado").length;
  const totalInscricoes = inscricoes.length;
  const leadsAtivos = leads.filter((l) => !["perdido", "ganho"].includes(l.status)).length;
  const empregosPotenciais = leads.reduce((s, l) => s + (l.potencial_empregos ?? 0), 0);

  // CBO
  const ativos = candidatos.filter((c) => c.status === "ativo");
  const comCbo = ativos.filter((c) => c.cbo_codigo && c.cbo_codigo.trim() !== "").length;
  const semCbo = ativos.length - comCbo;
  const pctCbo = ativos.length ? Math.round((comCbo / ativos.length) * 100) : 0;

  // Variação (últimos 30d vs 30d anteriores)
  const now = new Date();
  const d30 = subDays(now, 30);
  const d60 = subDays(now, 60);
  const variacao = (rows: any[]) => {
    const a = rows.filter((r) => r.criado_em && new Date(r.criado_em) >= d30).length;
    const b = rows.filter((r) => r.criado_em && new Date(r.criado_em) >= d60 && new Date(r.criado_em) < d30).length;
    if (!b) return a ? 100 : 0;
    return ((a - b) / b) * 100;
  };

  // Série temporal — novos candidatos por dia (30d)
  const serieCandidatos = Array.from({ length: 30 }).map((_, i) => {
    const dia = startOfDay(subDays(now, 29 - i));
    const diaStr = format(dia, "dd/MM");
    const count = candidatos.filter((c) => c.criado_em && startOfDay(new Date(c.criado_em)).getTime() === dia.getTime()).length;
    return { dia: diaStr, novos: count };
  });

  // Funil de candidaturas
  const etapas = ["inscrito", "triagem", "entrevista", "encaminhado", "contratado"];
  const funil = etapas.map((e) => ({ etapa: e, total: candidaturas.filter((c) => c.etapa === e).length }));

  // Empresas por porte
  const portes = ["MEI", "ME", "EPP", "Pequena", "Média", "Grande"];
  const porPorte = portes.map((p) => ({ name: p, value: empresas.filter((e) => (e.porte ?? "").toLowerCase() === p.toLowerCase()).length })).filter((x) => x.value > 0);

  // Alertas automáticos
  type Alert = { level: "high" | "med" | "low"; title: string; desc: string };
  const alerts: Alert[] = [];
  const semGeo = candidatos.filter((c) => c.status === "ativo" && c.geo_status !== "ok").length;
  if (semGeo > 0) alerts.push({ level: semGeo > 50 ? "high" : "med", title: `${semGeo} candidatos sem geolocalização`, desc: "Atualizar endereços para análises territoriais." });

  const inscritosParados = candidaturas.filter((c) => c.etapa === "inscrito" && c.criado_em && (Date.now() - new Date(c.criado_em).getTime()) > 7 * 86400_000).length;
  if (inscritosParados > 0) alerts.push({ level: inscritosParados > 20 ? "high" : "med", title: `${inscritosParados} candidaturas paradas há +7 dias`, desc: "Triagem pendente na fila de inscritos." });

  const empresasIncompletas = empresas.filter((e) => (e.pct_preenchimento ?? 0) < 50).length;
  if (empresasIncompletas > 0) alerts.push({ level: "low", title: `${empresasIncompletas} empresas com perfil < 50%`, desc: "Acionar para completar diagnóstico." });

  const vagasSemCand = vagas.filter((v) => v.status === "aberta" && !candidaturas.some((c) => c.vaga_id === v.id)).length;
  if (vagasSemCand > 0) alerts.push({ level: vagasSemCand > 5 ? "high" : "med", title: `${vagasSemCand} vagas abertas sem candidatos`, desc: "Disparar campanha segmentada." });

  const leadsNovos = leads.filter((l) => l.status === "novo" && l.criado_em && (Date.now() - new Date(l.criado_em).getTime()) > 3 * 86400_000).length;
  if (leadsNovos > 0) alerts.push({ level: "med", title: `${leadsNovos} leads de investimento sem contato há +3 dias`, desc: "Mover no Kanban de Atração." });

  if (!alerts.length) alerts.push({ level: "low", title: "Tudo em dia", desc: "Nenhum gargalo crítico detectado nos indicadores monitorados." });

  const alertColor = (l: Alert["level"]) => l === "high" ? "destructive" : l === "med" ? "default" : "secondary";

  return (
    <div className="p-6 space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard icon={Users} label="Candidatos ativos" value={totalCandidatos} delta={variacao(candidatos)} hint="vs 30d ant." />
        <KpiCard icon={Building2} label="Empresas" value={totalEmpresas} delta={variacao(empresas)} hint="vs 30d ant." accent="secondary" />
        <KpiCard icon={Briefcase} label="Vagas abertas" value={vagasAbertas} hint={`${vagas.length} total`} />
        <KpiCard icon={CheckCircle2} label="Contratados" value={contratados} hint="acumulado" accent="secondary" />
        <KpiCard icon={Handshake} label="Programas ativos" value={programasAtivos} hint={`${totalInscricoes} inscrições`} />
        <KpiCard icon={Target} label="Leads investimento" value={leadsAtivos} hint={`${empregosPotenciais} empregos pot.`} />
        <KpiCard icon={Tag} label="Com CBO" value={comCbo} hint={`${pctCbo}% do total`} accent="text-emerald-600" />
        <KpiCard icon={Tag} label="Sem CBO" value={semCbo} hint="a classificar" accent="text-orange-500" />
      </div>

      {/* Alertas */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-orange-500" /> Alertas automáticos
          </CardTitle>
          <CardDescription>Gargalos detectados nos últimos indicadores monitorados.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {alerts.map((a, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-md border bg-muted/30">
              <Badge variant={alertColor(a.level) as any} className="mt-0.5">
                {a.level === "high" ? "Alto" : a.level === "med" ? "Médio" : "OK"}
              </Badge>
              <div>
                <div className="font-medium text-sm">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.desc}</div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Novos candidatos (30 dias)</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={serieCandidatos}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="dia" tick={{ fontSize: 11 }} interval={4} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="novos" stroke="#1A5276" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Funil de candidaturas</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funil}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="etapa" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#E67E22" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Empresas por porte</CardTitle></CardHeader>
          <CardContent className="h-64">
            {porPorte.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={porPorte} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {porPorte.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Sem dados de porte ainda.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Destaques</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Taxa de contratação</span><span className="font-semibold">{candidaturas.length ? ((contratados / candidaturas.length) * 100).toFixed(1) : 0}%</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Empresas em diagnóstico (&lt;50%)</span><span className="font-semibold">{empresasIncompletas}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Candidatos matriculados</span><span className="font-semibold">{candidatos.filter((c) => c.matriculado).length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Interesse em qualificação</span><span className="font-semibold">{candidatos.filter((c) => c.interesse_curso).length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Vagas sem candidatos</span><span className="font-semibold">{vagasSemCand}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Atualizado</span><span className="text-xs">{format(now, "dd/MM HH:mm", { locale: ptBR })}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}