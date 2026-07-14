import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format, startOfWeek, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft, Users, Clock, Smile, MessageSquare, MapPin, TrendingUp, Sparkles,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Row {
  id: string;
  created_at: string;
  cidadao_cpf: string | null;
  cidadao_nome: string | null;
  canal: string | null;
  motivo: string | null;
  encaminhamento: string | null;
  atendente_id: string | null;
  atendente_nome: string | null;
  duracao_segundos: number | null;
  nps_nota: number | null;
}

const TEAL = "hsl(174 60% 25%)";
const AMBER = "hsl(38 92% 50%)";
const BLUE = "hsl(206 64% 28%)";
const COLORS = [TEAL, AMBER, BLUE, "hsl(280 50% 45%)", "hsl(0 60% 50%)", "hsl(140 50% 40%)", "hsl(20 60% 50%)"];

function fmtDur(s: number | null) {
  if (!s) return "—";
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}m ${ss.toString().padStart(2, "0")}s`;
}

export default function AtendimentosDesempenho() {
  const hoje = new Date();
  const padraoIni = format(subDays(hoje, 29), "yyyy-MM-dd");
  const padraoFim = format(hoje, "yyyy-MM-dd");
  const [dataIni, setDataIni] = useState(padraoIni);
  const [dataFim, setDataFim] = useState(padraoFim);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["desempenho-atendimentos", dataIni, dataFim],
    queryFn: async () => {
      const iniIso = new Date(`${dataIni}T00:00:00`).toISOString();
      const fimIso = new Date(`${dataFim}T23:59:59`).toISOString();
      const { data, error } = await supabase
        .from("vw_historico_atendimentos" as any)
        .select("id,created_at,cidadao_cpf,cidadao_nome,canal,motivo,encaminhamento,atendente_id,atendente_nome,duracao_segundos,nps_nota")
        .gte("created_at", iniIso)
        .lte("created_at", fimIso)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });

  // Bairros do cidadão (GeoHub leve) — buscar bairro nos cadastros pelo CPF
  const cpfsAtendidos = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => r.cidadao_cpf && set.add(r.cidadao_cpf));
    return Array.from(set);
  }, [rows]);

  const { data: bairrosPorCpf = {} } = useQuery({
    queryKey: ["bairros-cpf", cpfsAtendidos.length, dataIni, dataFim],
    enabled: cpfsAtendidos.length > 0,
    queryFn: async () => {
      const out: Record<string, string> = {};
      const chunk = 200;
      for (let i = 0; i < cpfsAtendidos.length; i += chunk) {
        const slice = cpfsAtendidos.slice(i, i + chunk);
        const [mut, cand] = await Promise.all([
          (supabase.from("cadastros_mutirao") as any).select("cpf,bairro").in("cpf", slice),
          (supabase.from("candidatos") as any).select("cpf,bairro").in("cpf", slice),
        ]);
        (mut.data ?? []).forEach((r: any) => { if (r.bairro && r.cpf) out[r.cpf] = r.bairro; });
        (cand.data ?? []).forEach((r: any) => { if (r.bairro && r.cpf && !out[r.cpf]) out[r.cpf] = r.bairro; });
      }
      return out;
    },
  });

  // KPIs globais
  const kpis = useMemo(() => {
    const total = rows.length;
    const duracoes = rows.map((r) => r.duracao_segundos ?? 0).filter((d) => d > 0);
    const duracaoMedia = duracoes.length ? Math.round(duracoes.reduce((a, b) => a + b, 0) / duracoes.length) : 0;
    const notas = rows.map((r) => r.nps_nota).filter((n): n is number => typeof n === "number");
    const npsMedio = notas.length ? +(notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : null;
    const atendentes = new Set(rows.map((r) => r.atendente_id).filter(Boolean)).size;
    return { total, duracaoMedia, npsMedio, atendentes, npsCount: notas.length };
  }, [rows]);

  // Comparativo por atendente
  const porAtendente = useMemo(() => {
    const map = new Map<string, { id: string; nome: string; total: number; dur: number[]; nps: number[]; presencial: number; whatsapp: number }>();
    rows.forEach((r) => {
      const id = r.atendente_id ?? "—";
      const nome = r.atendente_nome ?? "Sem nome";
      if (!map.has(id)) map.set(id, { id, nome, total: 0, dur: [], nps: [], presencial: 0, whatsapp: 0 });
      const a = map.get(id)!;
      a.total++;
      if (r.duracao_segundos) a.dur.push(r.duracao_segundos);
      if (typeof r.nps_nota === "number") a.nps.push(r.nps_nota);
      if (r.canal === "presencial") a.presencial++;
      if (r.canal === "whatsapp") a.whatsapp++;
    });
    return Array.from(map.values())
      .map((a) => ({
        ...a,
        duracaoMedia: a.dur.length ? Math.round(a.dur.reduce((x, y) => x + y, 0) / a.dur.length) : 0,
        npsMedio: a.nps.length ? +(a.nps.reduce((x, y) => x + y, 0) / a.nps.length).toFixed(1) : null,
      }))
      .sort((a, b) => b.total - a.total);
  }, [rows]);

  // Distribuição por canal
  const porCanal = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => {
      const k = r.canal ?? "—";
      m.set(k, (m.get(k) ?? 0) + 1);
    });
    return Array.from(m, ([name, value]) => ({ name, value }));
  }, [rows]);

  // Distribuição por encaminhamento
  const porEncaminhamento = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => {
      const k = r.encaminhamento ?? "—";
      m.set(k, (m.get(k) ?? 0) + 1);
    });
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [rows]);

  // Evolução semanal
  const porSemana = useMemo(() => {
    const m = new Map<string, { semana: string; total: number; nps: number[] }>();
    rows.forEach((r) => {
      const s = format(startOfWeek(new Date(r.created_at), { weekStartsOn: 1 }), "yyyy-MM-dd");
      if (!m.has(s)) m.set(s, { semana: s, total: 0, nps: [] });
      const w = m.get(s)!;
      w.total++;
      if (typeof r.nps_nota === "number") w.nps.push(r.nps_nota);
    });
    return Array.from(m.values())
      .sort((a, b) => a.semana.localeCompare(b.semana))
      .map((w) => ({
        semana: format(new Date(w.semana), "dd/MM", { locale: ptBR }),
        total: w.total,
        npsMedio: w.nps.length ? +(w.nps.reduce((x, y) => x + y, 0) / w.nps.length).toFixed(1) : null,
      }));
  }, [rows]);

  // Origem territorial (bairros)
  const porBairro = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => {
      if (!r.cidadao_cpf) return;
      const b = bairrosPorCpf[r.cidadao_cpf];
      if (!b) return;
      m.set(b, (m.get(b) ?? 0) + 1);
    });
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 12);
  }, [rows, bairrosPorCpf]);

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="container mx-auto flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/secretaria"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold" style={{ color: TEAL }}>Desempenho de Atendimentos</h1>
            <p className="text-xs text-muted-foreground">Leitura de gestão e coaching — não de punição</p>
          </div>
          <Badge variant="outline" className="hidden sm:inline-flex">{kpis.total} atendimentos</Badge>
        </div>
      </header>

      <main className="container mx-auto space-y-4 p-4">
        {/* Filtros */}
        <Card>
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <Label htmlFor="ini">Data inicial</Label>
              <Input id="ini" type="date" value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="fim">Data final</Label>
              <Input id="fim" type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
            </div>
            <div className="flex items-end gap-2 md:col-span-2">
              <Button variant="outline" size="sm" onClick={() => { setDataIni(format(subDays(hoje, 6), "yyyy-MM-dd")); setDataFim(padraoFim); }}>7d</Button>
              <Button variant="outline" size="sm" onClick={() => { setDataIni(format(subDays(hoje, 29), "yyyy-MM-dd")); setDataFim(padraoFim); }}>30d</Button>
              <Button variant="outline" size="sm" onClick={() => { setDataIni(format(subDays(hoje, 89), "yyyy-MM-dd")); setDataFim(padraoFim); }}>90d</Button>
              <Button variant="ghost" size="sm" asChild className="ml-auto">
                <Link to="/atendimentos/historico">Ver histórico</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi icon={<MessageSquare className="h-4 w-4" />} label="Volume" value={kpis.total.toString()} color={TEAL} />
          <Kpi icon={<Clock className="h-4 w-4" />} label="Duração média" value={fmtDur(kpis.duracaoMedia)} color={TEAL} />
          <Kpi icon={<Smile className="h-4 w-4" />} label={`NPS médio (${kpis.npsCount})`} value={kpis.npsMedio !== null ? `${kpis.npsMedio}` : "—"} color={AMBER} />
          <Kpi icon={<Users className="h-4 w-4" />} label="Atendentes ativos" value={kpis.atendentes.toString()} color={BLUE} />
        </div>

        <Tabs defaultValue="evolucao" className="space-y-3">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="evolucao">Evolução</TabsTrigger>
            <TabsTrigger value="atendentes">Comparativo</TabsTrigger>
            <TabsTrigger value="distribuicao">Distribuição</TabsTrigger>
            <TabsTrigger value="territorio">Território</TabsTrigger>
          </TabsList>

          <TabsContent value="evolucao" className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="h-4 w-4" style={{ color: TEAL }} /> Evolução semanal</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                {porSemana.length === 0 ? (
                  <EmptyChart />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={porSemana}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="semana" />
                      <YAxis yAxisId="l" />
                      <YAxis yAxisId="r" orientation="right" domain={[0, 10]} />
                      <RTooltip />
                      <Legend />
                      <Line yAxisId="l" type="monotone" dataKey="total" name="Atendimentos" stroke={TEAL} strokeWidth={2} />
                      <Line yAxisId="r" type="monotone" dataKey="npsMedio" name="NPS médio" stroke={AMBER} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="atendentes" className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4" style={{ color: TEAL }} /> Comparativo por atendente</CardTitle>
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Sparkles className="h-3 w-3" style={{ color: AMBER }} /> Use para identificar onde apoiar com coaching, não para ranquear.</p>
              </CardHeader>
              <CardContent className="h-72">
                {porAtendente.length === 0 ? <EmptyChart /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={porAtendente.map((a) => ({ nome: a.nome, total: a.total, npsMedio: a.npsMedio ?? 0 }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="nome" />
                      <YAxis yAxisId="l" />
                      <YAxis yAxisId="r" orientation="right" domain={[0, 10]} />
                      <RTooltip />
                      <Legend />
                      <Bar yAxisId="l" dataKey="total" name="Atendimentos" fill={TEAL} />
                      <Bar yAxisId="r" dataKey="npsMedio" name="NPS médio" fill={AMBER} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Atendente</TableHead>
                      <TableHead className="text-right">Volume</TableHead>
                      <TableHead className="text-right">Duração média</TableHead>
                      <TableHead className="text-right">Presencial</TableHead>
                      <TableHead className="text-right">WhatsApp</TableHead>
                      <TableHead className="text-right">NPS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {porAtendente.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Sem dados no período.</TableCell></TableRow>
                    ) : porAtendente.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.nome}</TableCell>
                        <TableCell className="text-right">{a.total}</TableCell>
                        <TableCell className="text-right">{fmtDur(a.duracaoMedia)}</TableCell>
                        <TableCell className="text-right">{a.presencial}</TableCell>
                        <TableCell className="text-right">{a.whatsapp}</TableCell>
                        <TableCell className="text-right">
                          {a.npsMedio !== null ? <Badge variant="outline" style={{ borderColor: AMBER, color: AMBER }}>{a.npsMedio}</Badge> : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="distribuicao" className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Por canal</CardTitle></CardHeader>
              <CardContent className="h-64">
                {porCanal.length === 0 ? <EmptyChart /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={porCanal} dataKey="value" nameKey="name" outerRadius={90} label>
                        {porCanal.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <RTooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Por encaminhamento</CardTitle></CardHeader>
              <CardContent className="h-64">
                {porEncaminhamento.length === 0 ? <EmptyChart /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={porEncaminhamento} layout="vertical" margin={{ left: 80 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={140} />
                      <RTooltip />
                      <Bar dataKey="value" fill={TEAL} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="territorio" className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><MapPin className="h-4 w-4" style={{ color: TEAL }} /> Origem territorial (Top bairros)</CardTitle>
                <p className="text-xs text-muted-foreground">Cruzamento com cadastros do GeoHub via CPF do cidadão atendido.</p>
              </CardHeader>
              <CardContent className="h-72">
                {porBairro.length === 0 ? <EmptyChart label="Sem bairros vinculados aos atendimentos do período." /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={porBairro} layout="vertical" margin={{ left: 100 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={160} />
                      <RTooltip />
                      <Bar dataKey="value" fill={BLUE} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
              <CardContent className="pt-0">
                <Button variant="outline" size="sm" asChild>
                  <Link to="/secretaria">Abrir GeoHub completo</Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {isLoading && <p className="text-center text-sm text-muted-foreground">Carregando…</p>}
      </main>
    </div>
  );
}

function Kpi({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: `${color}15`, color }}>
          {icon}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-lg font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyChart({ label = "Sem dados no período selecionado." }: { label?: string }) {
  return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">{label}</div>;
}