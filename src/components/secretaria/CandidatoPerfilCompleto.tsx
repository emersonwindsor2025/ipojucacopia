import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  User, Briefcase, GraduationCap, Brain, MapPin, History, Pencil,
  Phone, Mail, Calendar, Sparkles, Building2, Award, BookOpen, Navigation, Send,
  CheckCircle2, Clock, XCircle, Loader2, AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { IndicarVagaDialog } from "./IndicarVagaDialog";

interface Props {
  open: boolean;
  onClose: () => void;
  candidato: any | null;
  perfil?: any | null;
  onEdit?: () => void;
}

const fmtDate = (d?: string | null) => {
  if (!d) return "—";
  try { return format(new Date(d), "dd/MM/yyyy", { locale: ptBR }); } catch { return d; }
};
const fmtDateTime = (d?: string | null) => {
  if (!d) return "—";
  try { return format(new Date(d), "dd/MM/yyyy HH:mm", { locale: ptBR }); } catch { return d; }
};
const initials = (n?: string) =>
  (n || "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export function CandidatoPerfilCompleto({ open, onClose, candidato, perfil, onEdit }: Props) {
  const id = candidato?.id;
  const [indicarOpen, setIndicarOpen] = useState(false);

  const { data: cbosConfirmados = [] } = useQuery({
    queryKey: ["cand-perfil-cbos", id],
    enabled: !!id && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("cbo_codigo, cbo_titulo, prioridade")
        .eq("candidato_id", id)
        .eq("status", "confirmado")
        .order("prioridade", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: candidaturas = [] } = useQuery({
    queryKey: ["cand-perfil-candidaturas", id],
    enabled: !!id && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidaturas")
        .select("id, etapa, score_ia, criado_em, encaminhado_em, parecer_secretaria, vagas(id, titulo, empresas(nome))")
        .eq("candidato_id", id)
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const candIds = candidaturas.map((c: any) => c.id);
  const { data: entrevistas = [] } = useQuery({
    queryKey: ["cand-perfil-entrevistas", id, candIds],
    enabled: !!id && open && candIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entrevistas")
        .select("id, candidatura_id, data_hora, local, status")
        .in("candidatura_id", candIds);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: matriculas = [] } = useQuery({
    queryKey: ["cand-perfil-matriculas", id],
    enabled: !!id && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ead_matriculas")
        .select("id, status, progresso_pct, matriculado_em, concluido_em, ead_cursos(titulo)")
        .eq("candidato_id", id);
      if (error) return [];
      return data ?? [];
    },
  });

  const { data: acao } = useQuery({
    queryKey: ["cand-perfil-acao", candidato?.acao_mutirao_id],
    enabled: !!candidato?.acao_mutirao_id && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("acoes_mutirao")
        .select("nome, tipo, data_inicio, data_fim")
        .eq("id", candidato.acao_mutirao_id)
        .maybeSingle();
      return data;
    },
  });

  if (!candidato) return null;

  const etapaCounts = candidaturas.reduce((acc: Record<string, number>, c: any) => {
    acc[c.etapa] = (acc[c.etapa] || 0) + 1; return acc;
  }, {});

  const scoreColor = (s?: number | null) =>
    s == null ? "bg-muted" : s >= 70 ? "bg-accent text-accent-foreground" :
    s >= 50 ? "bg-secondary text-secondary-foreground" : "bg-destructive text-destructive-foreground";

  return (
    <>
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-3xl overflow-y-auto p-0">
        {/* Header */}
        <SheetHeader className="p-6 pb-4 bg-gradient-to-br from-primary/5 to-secondary/5 border-b">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 ring-2 ring-background shadow-md">
              <AvatarImage src={candidato.avatar_url} />
              <AvatarFallback className="bg-secondary text-secondary-foreground font-bold text-xl">
                {initials(candidato.nome_completo)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <SheetTitle className="text-left text-xl">{candidato.nome_completo}</SheetTitle>
              {candidato.como_chamar && (
                <p className="text-sm text-muted-foreground">"{candidato.como_chamar}"</p>
              )}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {candidato.conta_ativa && <Badge className="bg-accent/20 text-accent border-accent/30 text-xs">Conta ativa</Badge>}
                {candidato.is_pcd && <Badge variant="outline" className="text-xs">PCD</Badge>}
                {candidato.tem_mei && <Badge variant="outline" className="text-xs">MEI</Badge>}
                {candidato.quer_empreender && <Badge variant="outline" className="text-xs">Empreendedor</Badge>}
                {perfil?.perfil_primario && (
                  <Badge className="bg-primary/10 text-primary text-xs">
                    <Brain className="h-3 w-3 mr-1" /> {perfil.perfil_primario}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-4 mt-3 text-xs text-muted-foreground">
                {candidato.telefone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{candidato.telefone}</span>}
                {candidato.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{candidato.email}</span>}
                {candidato.cidade && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{candidato.cidade}{candidato.bairro ? ` — ${candidato.bairro}` : ""}</span>}
              </div>
            </div>
            <div className="flex flex-col gap-1.5 shrink-0">
              <Button
                size="sm"
                onClick={() => setIndicarOpen(true)}
                className="gap-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/90"
              >
                <Send className="h-3.5 w-3.5" /> Indicar para vaga
              </Button>
              {onEdit && (
                <Button size="sm" variant="outline" onClick={onEdit} className="gap-1.5">
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </Button>
              )}
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <StatBox label="Score" value={Number(candidato.score_geral ?? 0).toFixed(0)} />
            <StatBox label="Candidaturas" value={candidaturas.length} />
            <StatBox label="Entrevistas" value={entrevistas.length} />
            <StatBox label="Cursos EAD" value={matriculas.length} />
          </div>
        </SheetHeader>

        <Tabs defaultValue="resumo" className="p-6">
          <TabsList className="grid grid-cols-6 w-full">
            <TabsTrigger value="resumo"><Sparkles className="h-4 w-4 mr-1.5" />Resumo</TabsTrigger>
            <TabsTrigger value="pessoal"><User className="h-4 w-4 mr-1.5" />Pessoal</TabsTrigger>
            <TabsTrigger value="profissional"><Briefcase className="h-4 w-4 mr-1.5" />Profis.</TabsTrigger>
            <TabsTrigger value="comportamental"><Brain className="h-4 w-4 mr-1.5" />Perfil</TabsTrigger>
            <TabsTrigger value="geo"><MapPin className="h-4 w-4 mr-1.5" />Geo</TabsTrigger>
            <TabsTrigger value="historico"><History className="h-4 w-4 mr-1.5" />Histórico</TabsTrigger>
          </TabsList>

          {/* RESUMO */}
          <TabsContent value="resumo" className="space-y-4 mt-4">
            <Section icon={Sparkles} title="Visão Geral">
              <Grid items={[
                { label: "Área desejada", value: candidato.area_atuacao_desejada },
                { label: "Situação atual", value: candidato.situacao_atual },
                { label: "Escolaridade", value: (candidato.escolaridade ?? "").replace(/_/g, " ") },
                { label: "Origem cadastro", value: candidato.origem_cadastro },
                { label: "Ação/Mutirão", value: acao?.nome },
              ]} />
              {(cbosConfirmados.length > 0 || candidato.cbo_codigo) && (
                <div className="mt-3">
                  <p className="text-[11px] uppercase text-muted-foreground font-semibold mb-1.5">CBOs ({cbosConfirmados.length || 1}/3)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(cbosConfirmados.length ? cbosConfirmados : [{ cbo_codigo: candidato.cbo_codigo, cbo_titulo: candidato.cbo_titulo, prioridade: 1 }])
                      .map((c: any) => (
                        <Badge key={c.cbo_codigo} variant={c.prioridade === 1 ? "default" : "outline"} className="gap-1">
                          {c.prioridade === 1 ? "★ " : ""}{c.cbo_codigo} — {c.cbo_titulo}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}
            </Section>

            {candidato.skills?.length > 0 && (
              <Section icon={Award} title={`Skills (${candidato.skills.length})`}>
                <div className="flex flex-wrap gap-1.5">
                  {candidato.skills.map((s: string) => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                </div>
              </Section>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <Card><CardContent className="p-4">
                <p className="text-xs uppercase text-muted-foreground mb-2 font-semibold">Funil de candidaturas</p>
                {Object.keys(etapaCounts).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma candidatura</p>
                ) : (
                  <div className="space-y-1">
                    {Object.entries(etapaCounts).map(([etapa, count]) => (
                      <div key={etapa} className="flex justify-between text-sm">
                        <span className="capitalize">{etapa}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent></Card>
              <Card><CardContent className="p-4">
                <p className="text-xs uppercase text-muted-foreground mb-2 font-semibold">Preferências de contato</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Canal</span><span>{candidato.canal_preferido ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Horário</span><span>{candidato.horario_preferido ?? "—"}</span></div>
                  {candidato.canais_preferidos?.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {candidato.canais_preferidos.map((c: string) => <Badge key={c} variant="outline" className="text-[10px]">{c}</Badge>)}
                    </div>
                  )}
                </div>
              </CardContent></Card>
            </div>
          </TabsContent>

          {/* PESSOAL */}
          <TabsContent value="pessoal" className="space-y-4 mt-4">
            <Section icon={User} title="Dados Pessoais">
              <Grid items={[
                { label: "Nome completo", value: candidato.nome_completo },
                { label: "Como chamar", value: candidato.como_chamar },
                { label: "Sexo", value: candidato.sexo },
                { label: "Nascimento", value: fmtDate(candidato.data_nascimento) },
                { label: "PCD", value: candidato.is_pcd ? "Sim" : "Não" },
                { label: "CNH", value: candidato.cnh },
              ]} />
            </Section>
            <Section icon={Phone} title="Contato">
              <Grid items={[
                { label: "Telefone principal", value: candidato.telefone },
                { label: "Telefone secundário", value: candidato.telefone_secundario },
                { label: "Email", value: candidato.email },
                { label: "Canal preferido", value: candidato.canal_preferido },
              ]} />
            </Section>
            <Section icon={MapPin} title="Endereço">
              <Grid items={[
                { label: "Logradouro", value: candidato.endereco },
                { label: "Bairro", value: candidato.bairro },
                { label: "Cidade", value: candidato.cidade },
                { label: "CEP", value: candidato.cep },
              ]} />
            </Section>
          </TabsContent>

          {/* PROFISSIONAL */}
          <TabsContent value="profissional" className="space-y-4 mt-4">
            <Section icon={Briefcase} title="Atuação Profissional">
              <Grid items={[
                { label: "Situação atual", value: candidato.situacao_atual },
                { label: "Área desejada", value: candidato.area_atuacao_desejada },
                { label: "MEI", value: candidato.tem_mei ? "Sim" : "Não" },
                { label: "Quer empreender", value: candidato.quer_empreender ? "Sim" : "Não" },
                { label: "Idioma", value: candidato.idioma },
              ]} />
              {(cbosConfirmados.length > 0 || candidato.cbo_codigo) && (
                <div className="mt-3">
                  <p className="text-[11px] uppercase text-muted-foreground font-semibold mb-1.5">CBOs ({cbosConfirmados.length || 1}/3)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(cbosConfirmados.length ? cbosConfirmados : [{ cbo_codigo: candidato.cbo_codigo, cbo_titulo: candidato.cbo_titulo, prioridade: 1 }])
                      .map((c: any) => (
                        <Badge key={c.cbo_codigo} variant={c.prioridade === 1 ? "default" : "outline"} className="gap-1">
                          {c.prioridade === 1 ? "★ " : ""}{c.cbo_codigo} — {c.cbo_titulo}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}
            </Section>

            {candidato.experiencia_profissional && (
              <Section icon={Briefcase} title="Experiência">
                <p className="text-sm whitespace-pre-wrap">{candidato.experiencia_profissional}</p>
              </Section>
            )}

            <Section icon={GraduationCap} title="Formação">
              <Grid items={[
                { label: "Escolaridade", value: (candidato.escolaridade ?? "").replace(/_/g, " ") },
                { label: "Cursos técnicos", value: candidato.cursos_tecnicos },
                { label: "Interesse em curso", value: candidato.interesse_curso ? "Sim" : "Não" },
                { label: "Curso desejado", value: candidato.curso_desejado },
              ]} />
            </Section>

            {candidato.skills?.length > 0 && (
              <Section icon={Award} title={`Skills (${candidato.skills.length})`}>
                <div className="flex flex-wrap gap-1.5">
                  {candidato.skills.map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)}
                </div>
              </Section>
            )}

            {matriculas.length > 0 && (
              <Section icon={BookOpen} title="Cursos EAD">
                <div className="space-y-2">
                  {matriculas.map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 p-2 rounded border">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{m.ead_cursos?.titulo ?? "Curso"}</p>
                        <p className="text-xs text-muted-foreground">Matriculado em {fmtDate(m.matriculado_em)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <Badge variant={m.status === "concluido" ? "default" : "outline"} className="text-xs">
                          {m.status}
                        </Badge>
                        <p className="text-xs mt-1">{Math.round(m.progresso_pct ?? 0)}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </TabsContent>

          {/* COMPORTAMENTAL */}
          <TabsContent value="comportamental" className="space-y-4 mt-4">
            {perfil ? (
              <>
                <div className="rounded-lg border p-4 bg-gradient-to-br from-primary/5 to-transparent">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <Badge className="bg-primary text-primary-foreground">{perfil.perfil_primario}</Badge>
                    {perfil.perfil_secundario && <Badge variant="outline">{perfil.perfil_secundario}</Badge>}
                    {perfil.risco_turnover && (
                      <Badge variant={perfil.risco_turnover === "baixo" ? "secondary" : perfil.risco_turnover === "medio" ? "outline" : "destructive"} className="text-xs ml-auto">
                        Turnover: {perfil.risco_turnover}
                      </Badge>
                    )}
                  </div>
                  {perfil.descricao_perfil && (
                    <p className="text-sm text-muted-foreground">{perfil.descricao_perfil}</p>
                  )}
                </div>

                <Section icon={Brain} title="DISC">
                  <div className="space-y-2">
                    <ScoreRow label="Dominância (D)" value={perfil.score_d} />
                    <ScoreRow label="Influência (I)" value={perfil.score_i} />
                    <ScoreRow label="Estabilidade (S)" value={perfil.score_s} />
                    <ScoreRow label="Conformidade (C)" value={perfil.score_c} />
                  </div>
                </Section>

                <Section icon={Brain} title="Big Five">
                  <div className="space-y-2">
                    <ScoreRow label="Abertura" value={perfil.bf_abertura} />
                    <ScoreRow label="Consciência" value={perfil.bf_consciencia} />
                    <ScoreRow label="Extroversão" value={perfil.bf_extroversao} />
                    <ScoreRow label="Agradabilidade" value={perfil.bf_agradabilidade} />
                    <ScoreRow label="Neuroticismo" value={perfil.bf_neuroticismo} />
                  </div>
                </Section>

                <div className="grid sm:grid-cols-2 gap-3">
                  {perfil.pontos_fortes?.length > 0 && (
                    <Card><CardContent className="p-4">
                      <p className="text-xs uppercase text-muted-foreground mb-2 font-semibold">Pontos fortes</p>
                      <div className="flex flex-wrap gap-1.5">
                        {perfil.pontos_fortes.map((p: string, i: number) => (
                          <Badge key={i} variant="secondary" className="text-xs">{p}</Badge>
                        ))}
                      </div>
                    </CardContent></Card>
                  )}
                  {perfil.pontos_atencao?.length > 0 && (
                    <Card><CardContent className="p-4">
                      <p className="text-xs uppercase text-muted-foreground mb-2 font-semibold">Pontos de atenção</p>
                      <div className="flex flex-wrap gap-1.5">
                        {perfil.pontos_atencao.map((p: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs border-destructive/50 text-destructive">{p}</Badge>
                        ))}
                      </div>
                    </CardContent></Card>
                  )}
                </div>

                {perfil.vagas_ideais?.length > 0 && (
                  <Section icon={Briefcase} title="Vagas ideais">
                    <div className="flex flex-wrap gap-1.5">
                      {perfil.vagas_ideais.map((v: string, i: number) => (
                        <Badge key={i} variant="outline" className="text-xs">{v}</Badge>
                      ))}
                    </div>
                  </Section>
                )}
              </>
            ) : (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <Brain className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium">Perfil comportamental não realizado</p>
                <p className="text-xs text-muted-foreground mt-1">O candidato precisa completar a avaliação comportamental.</p>
              </div>
            )}
          </TabsContent>

          {/* GEO */}
          <TabsContent value="geo" className="space-y-4 mt-4">
            <GeoStatusCard candidato={candidato} />
            <Section icon={MapPin} title="Georreferenciamento">
              <Grid items={[
                { label: "Status geo", value: candidato.geo_status },
                { label: "Latitude", value: candidato.latitude },
                { label: "Longitude", value: candidato.longitude },
                { label: "Cidade", value: candidato.cidade },
                { label: "Bairro", value: candidato.bairro },
                { label: "CEP", value: candidato.cep },
                { label: "Endereço", value: candidato.endereco },
              ]} />
            </Section>

            {candidato.latitude && candidato.longitude ? (
              <Card><CardContent className="p-0 overflow-hidden rounded-lg">
                <iframe
                  title="Mapa do candidato"
                  className="w-full h-[360px] border-0"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(candidato.longitude) - 0.01}%2C${Number(candidato.latitude) - 0.01}%2C${Number(candidato.longitude) + 0.01}%2C${Number(candidato.latitude) + 0.01}&layer=mapnik&marker=${candidato.latitude}%2C${candidato.longitude}`}
                />
                <div className="p-3 flex justify-end">
                  <a
                    href={`https://www.google.com/maps?q=${candidato.latitude},${candidato.longitude}`}
                    target="_blank" rel="noreferrer"
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Navigation className="h-3 w-3" /> Abrir no Google Maps
                  </a>
                </div>
              </CardContent></Card>
            ) : (
              <div className="rounded-lg border border-dashed p-8 text-center">
                <MapPin className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium">Endereço não georreferenciado</p>
                <p className="text-xs text-muted-foreground mt-1">As coordenadas serão geradas após a confirmação do endereço.</p>
              </div>
            )}
          </TabsContent>

          {/* HISTÓRICO */}
          <TabsContent value="historico" className="space-y-4 mt-4">
            <Section icon={Building2} title={`Candidaturas / Indicações (${candidaturas.length})`}>
              {candidaturas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma candidatura registrada.</p>
              ) : (
                <div className="space-y-2">
                  {candidaturas.map((c: any) => (
                    <div key={c.id} className="rounded border p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{c.vagas?.titulo ?? "Vaga removida"}</p>
                          <p className="text-xs text-muted-foreground">{c.vagas?.empresas?.nome ?? "—"}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <Badge variant="outline" className="text-xs capitalize">{c.etapa}</Badge>
                          {c.score_ia != null && (
                            <Badge className={`${scoreColor(c.score_ia)} text-xs`}>Score {c.score_ia}</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Criada: {fmtDate(c.criado_em)}</span>
                        {c.encaminhado_em && (
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Encaminhada: {fmtDate(c.encaminhado_em)}</span>
                        )}
                      </div>
                      {c.parecer_secretaria && (
                        <p className="text-xs italic text-muted-foreground border-l-2 border-muted pl-2 mt-1">{c.parecer_secretaria}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={Calendar} title={`Entrevistas (${entrevistas.length})`}>
              {entrevistas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma entrevista agendada.</p>
              ) : (
                <div className="space-y-2">
                  {entrevistas.map((e: any) => (
                    <div key={e.id} className="flex items-center justify-between gap-2 p-2 rounded border">
                      <div>
                        <p className="text-sm font-medium">{fmtDateTime(e.data_hora)}</p>
                        {e.local && <p className="text-xs text-muted-foreground">{e.local}</p>}
                      </div>
                      {e.status && <Badge variant="outline" className="text-xs">{e.status}</Badge>}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {acao && (
              <Section icon={Sparkles} title="Origem do cadastro">
                <Grid items={[
                  { label: "Origem", value: candidato.origem_cadastro },
                  { label: "Ação", value: acao.nome },
                  { label: "Tipo", value: acao.tipo },
                  { label: "Período", value: acao.data_inicio ? `${fmtDate(acao.data_inicio)} → ${fmtDate(acao.data_fim)}` : null },
                ]} />
              </Section>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
    <IndicarVagaDialog
      open={indicarOpen}
      onClose={() => setIndicarOpen(false)}
      candidato={candidato}
    />
    </>
  );
}

function StatBox({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-lg bg-background/70 border p-2 text-center">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] uppercase text-muted-foreground tracking-wide">{label}</p>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h4 className="font-semibold text-sm">{title}</h4>
      </div>
      {children}
      <Separator className="mt-4" />
    </div>
  );
}

function Grid({ items }: { items: { label: string; value: any }[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.label}>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
          <p className="text-sm font-medium break-words">{item.value || "—"}</p>
        </div>
      ))}
    </div>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const pct = Math.min(Number(value || 0), 100);
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{pct}</span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}

function GeoStatusCard({ candidato }: { candidato: any }) {
  const status: string = candidato?.geo_status || "pendente";
  const lat = candidato?.latitude != null ? Number(candidato.latitude) : null;
  const lng = candidato?.longitude != null ? Number(candidato.longitude) : null;
  const atualizado = candidato?.geo_atualizado_em;

  const map: Record<string, { label: string; icon: any; className: string; hint: string }> = {
    ok: {
      label: "Concluído",
      icon: CheckCircle2,
      className: "bg-green-50 border-green-200 text-green-800 dark:bg-green-950/30 dark:text-green-300",
      hint: "Endereço geocodificado com sucesso.",
    },
    processando: {
      label: "Processando",
      icon: Loader2,
      className: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300",
      hint: "O agente está tentando localizar o endereço.",
    },
    pendente: {
      label: "Pendente",
      icon: Clock,
      className: "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
      hint: "Aguardando o próximo lote do agente de georreferenciamento (roda a cada 1 min).",
    },
    erro: {
      label: "Erro",
      icon: XCircle,
      className: "bg-red-50 border-red-200 text-red-800 dark:bg-red-950/30 dark:text-red-300",
      hint: "Falha ao consultar o provedor. Será reprocessado automaticamente.",
    },
    nao_encontrado: {
      label: "Não encontrado",
      icon: AlertTriangle,
      className: "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-950/30 dark:text-orange-300",
      hint: "Endereço não localizado. Revise CEP/bairro/rua para melhorar o resultado.",
    },
    sem_endereco: {
      label: "Sem endereço",
      icon: AlertTriangle,
      className: "bg-muted border-border text-muted-foreground",
      hint: "Candidato sem dados de endereço suficientes para geocodificar.",
    },
  };
  const cfg = map[status] || map.pendente;
  const Icon = cfg.icon;
  const municipio = candidato?.cidade || "—";

  return (
    <Card className={`border ${cfg.className}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Icon className={`h-6 w-6 mt-0.5 ${status === "processando" ? "animate-spin" : ""}`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold uppercase tracking-wide">{cfg.label}</span>
              {atualizado && (
                <span className="text-[11px] opacity-75">· atualizado em {fmtDateTime(atualizado)}</span>
              )}
            </div>
            <p className="text-xs mt-1 opacity-90">{cfg.hint}</p>

            <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="opacity-70">Município</div>
                <div className="font-medium truncate">{municipio}</div>
              </div>
              <div>
                <div className="opacity-70">Latitude</div>
                <div className="font-mono">{lat != null ? lat.toFixed(6) : "—"}</div>
              </div>
              <div>
                <div className="opacity-70">Longitude</div>
                <div className="font-mono">{lng != null ? lng.toFixed(6) : "—"}</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}