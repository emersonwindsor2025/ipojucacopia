import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import {
  Loader2, Sparkles, CheckCircle2, XCircle, Pencil, ArrowLeft,
  GraduationCap, Briefcase, BookOpen, ShieldCheck, AlertTriangle, Search,
} from "lucide-react";

type Confianca = "alta" | "media" | "baixa";
type StatusSug = "pendente" | "confirmado" | "rejeitado";

type Sugestao = {
  id: string;
  candidato_id: string;
  cbo_codigo: string;
  cbo_titulo: string;
  prioridade: number;
  confianca: Confianca;
  justificativa: string | null;
  origem_campos: string | null;
  status: StatusSug;
  criado_em: string;
};

type CandidatoFonte = {
  id: string;
  nome_completo: string | null;
  escolaridade: string | null;
  cursos_tecnicos: string | null;
  experiencia_profissional: string | null;
  area_atuacao_desejada: string | null;
  cbo_codigo: string | null;
  cbo_titulo: string | null;
};

type Agrupado = {
  candidato: CandidatoFonte;
  principal: Sugestao;
  alternativas: Sugestao[];
};

const confiancaLabel: Record<Confianca, string> = {
  alta: "Alta confiança",
  media: "Média confiança",
  baixa: "Baixa confiança",
};

function ConfiancaBadge({ c }: { c: Confianca }) {
  const cls =
    c === "alta"
      ? "bg-emerald-600 hover:bg-emerald-600 text-white"
      : c === "media"
      ? "bg-amber-500 hover:bg-amber-500 text-white"
      : "bg-orange-600 hover:bg-orange-600 text-white";
  return <Badge className={cls}>{confiancaLabel[c]}</Badge>;
}

export default function TriagemCbo() {
  const { user, roles, loading: authLoading } = useAuth();
  const autorizado = roles?.some((r) => r === "admin" || r === "secretaria");

  // KPIs
  const [kpis, setKpis] = useState({
    semCbo: 0,
    pendentes: 0,
    confirmadas: 0,
    alta: 0,
    media: 0,
    baixa: 0,
  });
  const [loadingKpis, setLoadingKpis] = useState(true);

  // Lista
  const [filtro, setFiltro] = useState<"baixa_media" | "todas" | "alta">("baixa_media");
  const [busca, setBusca] = useState("");
  const [linhas, setLinhas] = useState<Agrupado[]>([]);
  const [loadingLista, setLoadingLista] = useState(false);

  // IA
  const [enriquecendo, setEnriquecendo] = useState(false);
  const [classificandoTudo, setClassificandoTudo] = useState(false);
  const [progressoTudo, setProgressoTudo] = useState<{ lotes: number; processados: number; alta: number; media: number; baixa: number } | null>(null);
  const cancelarTudoRef = (globalThis as any).__cboCancelRef ?? { current: false };
  (globalThis as any).__cboCancelRef = cancelarTudoRef;
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobIniciadoEm, setJobIniciadoEm] = useState<string | null>(null);

  // Ações
  const [selecionada, setSelecionada] = useState<{
    agrupado: Agrupado;
    sugestao: Sugestao;
  } | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const [rejeitando, setRejeitando] = useState<Agrupado | null>(null);
  const [executandoRejeicao, setExecutandoRejeicao] = useState(false);

  // Edição manual
  const [editandoFor, setEditandoFor] = useState<Agrupado | null>(null);
  const [cboBusca, setCboBusca] = useState("");
  const [cboResultados, setCboResultados] = useState<{ codigo: string; titulo: string }[]>([]);
  const [buscandoCbo, setBuscandoCbo] = useState(false);

  // Confirmação em lote (alta)
  const [loteAberto, setLoteAberto] = useState(false);
  const [executandoLote, setExecutandoLote] = useState(false);

  const carregarKpis = useCallback(async () => {
    setLoadingKpis(true);
    const [semCboQ, pendQ, confQ, confiancaQ] = await Promise.all([
      supabase
        .from("candidatos")
        .select("id", { count: "exact", head: true })
        .or("cbo_codigo.is.null,cbo_codigo.eq."),
      supabase
        .from("candidato_cbo_sugestoes")
        .select("id", { count: "exact", head: true })
        .eq("status", "pendente")
        .eq("prioridade", 1),
      supabase
        .from("candidato_cbo_sugestoes")
        .select("id", { count: "exact", head: true })
        .eq("status", "confirmado"),
      supabase
        .from("candidato_cbo_sugestoes")
        .select("confianca")
        .eq("status", "pendente")
        .eq("prioridade", 1),
    ]);

    const por: Record<Confianca, number> = { alta: 0, media: 0, baixa: 0 };
    (confiancaQ.data || []).forEach((r: any) => {
      if (r?.confianca && por[r.confianca as Confianca] !== undefined) por[r.confianca as Confianca]++;
    });

    setKpis({
      semCbo: semCboQ.count || 0,
      pendentes: pendQ.count || 0,
      confirmadas: confQ.count || 0,
      alta: por.alta,
      media: por.media,
      baixa: por.baixa,
    });
    setLoadingKpis(false);
  }, []);

  const carregarLista = useCallback(async () => {
    setLoadingLista(true);

    // Confiança alvo
    let confiancasAlvo: Confianca[] = ["baixa", "media"];
    if (filtro === "alta") confiancasAlvo = ["alta"];
    if (filtro === "todas") confiancasAlvo = ["alta", "media", "baixa"];

    // 1) Pegamos principais (prioridade=1) pendentes na confiança alvo
    const { data: principais, error: e1 } = await supabase
      .from("candidato_cbo_sugestoes")
      .select("*")
      .eq("status", "pendente")
      .eq("prioridade", 1)
      .in("confianca", confiancasAlvo)
      .order("criado_em", { ascending: false })
      .limit(100);

    if (e1) {
      toast({ title: "Erro ao carregar sugestões", description: e1.message, variant: "destructive" });
      setLinhas([]);
      setLoadingLista(false);
      return;
    }

    if (!principais || principais.length === 0) {
      setLinhas([]);
      setLoadingLista(false);
      return;
    }

    const candidatoIds = Array.from(new Set(principais.map((p) => p.candidato_id)));

    // 2) Candidatos (campos-fonte)
    const { data: cands } = await supabase
      .from("candidatos")
      .select("id, nome_completo, escolaridade, cursos_tecnicos, experiencia_profissional, area_atuacao_desejada, cbo_codigo, cbo_titulo")
      .in("id", candidatoIds);

    const candMap = new Map<string, CandidatoFonte>();
    (cands || []).forEach((c: any) => candMap.set(c.id, c as CandidatoFonte));

    // 3) Alternativas (prioridade 2/3) ainda pendentes
    const { data: alts } = await supabase
      .from("candidato_cbo_sugestoes")
      .select("*")
      .in("candidato_id", candidatoIds)
      .gt("prioridade", 1)
      .eq("status", "pendente");

    const altMap = new Map<string, Sugestao[]>();
    (alts || []).forEach((a: any) => {
      const arr = altMap.get(a.candidato_id) || [];
      arr.push(a as Sugestao);
      altMap.set(a.candidato_id, arr);
    });

    const agrupados: Agrupado[] = principais
      .map((p: any) => {
        const cand = candMap.get(p.candidato_id);
        if (!cand) return null;
        const alternativas = (altMap.get(p.candidato_id) || []).sort((x, y) => x.prioridade - y.prioridade);
        return { candidato: cand, principal: p as Sugestao, alternativas };
      })
      .filter(Boolean) as Agrupado[];

    setLinhas(agrupados);
    setLoadingLista(false);
  }, [filtro]);

  useEffect(() => {
    if (autorizado) {
      carregarKpis();
      carregarLista();
    }
  }, [autorizado, carregarKpis, carregarLista]);

  // Recupera job ativo (executando/pausado) deste usuário ao montar — retoma após refresh.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      if (!autorizado || !user) return;
      const { data } = await supabase
        .from("cbo_classificacao_jobs")
        .select("*")
        .eq("usuario_id", user.id)
        .in("status", ["executando", "pausado"])
        .order("iniciado_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelado || !data) return;
      setJobId(data.id);
      setJobIniciadoEm(data.iniciado_em);
      setProgressoTudo({
        lotes: Number(data.lotes ?? 0),
        processados: Number(data.processados ?? 0),
        alta: Number(data.alta ?? 0),
        media: Number(data.media ?? 0),
        baixa: Number(data.baixa ?? 0),
      });
      // Se estava "executando" provavelmente houve refresh → marca como pausado para o usuário decidir.
      if (data.status === "executando") {
        await supabase
          .from("cbo_classificacao_jobs")
          .update({ status: "pausado" })
          .eq("id", data.id);
      }
    })();
    return () => { cancelado = true; };
  }, [autorizado, user]);

  const linhasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return linhas;
    return linhas.filter((l) => {
      const nome = (l.candidato.nome_completo || "").toLowerCase();
      const cod = (l.principal.cbo_codigo || "").toLowerCase();
      const tit = (l.principal.cbo_titulo || "").toLowerCase();
      return nome.includes(q) || cod.includes(q) || tit.includes(q);
    });
  }, [busca, linhas]);

  async function classificarComIA() {
    setEnriquecendo(true);
    try {
      const { data, error } = await supabase.functions.invoke("enriquecer-cbo", {
        body: { limite: 20 },
      });
      if (error) throw error;
      const r = (data || {}) as any;
      toast({
        title: "Classificação concluída",
        description: `Processados: ${r.processados ?? 0} · Alta: ${r.alta ?? 0} · Média: ${r.media ?? 0} · Baixa: ${r.baixa ?? 0}`,
      });
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      toast({
        title: "Função enriquecer-cbo indisponível",
        description: err?.message || "Confirme com o suporte se a Edge Function foi publicada.",
        variant: "destructive",
      });
    } finally {
      setEnriquecendo(false);
    }
  }

  async function classificarTudoEmBackground() {
    if (!user) return;

    // 1) Recupera ou cria job ativo do usuário (retomada após refresh/pausa).
    let activeJob: any = null;
    const { data: existente } = await supabase
      .from("cbo_classificacao_jobs")
      .select("*")
      .eq("usuario_id", user.id)
      .in("status", ["executando", "pausado"])
      .maybeSingle();

    if (existente) {
      activeJob = existente;
      await supabase
        .from("cbo_classificacao_jobs")
        .update({ status: "executando", ultimo_erro: null })
        .eq("id", existente.id);
    } else {
      const { data: novo, error: eIns } = await supabase
        .from("cbo_classificacao_jobs")
        .insert({ usuario_id: user.id, status: "executando" })
        .select("*")
        .single();
      if (eIns || !novo) {
        toast({ title: "Não foi possível iniciar o job", description: eIns?.message, variant: "destructive" });
        return;
      }
      activeJob = novo;
    }

    setJobId(activeJob.id);
    setJobIniciadoEm(activeJob.iniciado_em);
    setClassificandoTudo(true);
    cancelarTudoRef.current = false;
    const acc = {
      lotes: Number(activeJob.lotes ?? 0),
      processados: Number(activeJob.processados ?? 0),
      alta: Number(activeJob.alta ?? 0),
      media: Number(activeJob.media ?? 0),
      baixa: Number(activeJob.baixa ?? 0),
    };
    setProgressoTudo({ ...acc });

    try {
      while (!cancelarTudoRef.current) {
        const { data, error } = await supabase.functions.invoke("enriquecer-cbo", {
          body: { limite: 25 },
        });
        if (error) throw error;
        const r = (data || {}) as any;
        const processados = Number(r.processados ?? 0);
        acc.lotes += 1;
        acc.processados += processados;
        acc.alta += Number(r.alta ?? 0);
        acc.media += Number(r.media ?? 0);
        acc.baixa += Number(r.baixa ?? 0);
        setProgressoTudo({ ...acc });

        // Persiste progresso a cada lote — sobrevive a refresh.
        await supabase
          .from("cbo_classificacao_jobs")
          .update({
            lotes: acc.lotes,
            processados: acc.processados,
            alta: acc.alta,
            media: acc.media,
            baixa: acc.baixa,
          })
          .eq("id", activeJob.id);

        if (processados === 0) {
          await supabase
            .from("cbo_classificacao_jobs")
            .update({ status: "concluido", finalizado_em: new Date().toISOString() })
            .eq("id", activeJob.id);
          setJobId(null);
          break;
        }
        await new Promise((res) => setTimeout(res, 800)); // respiro entre lotes
      }

      if (cancelarTudoRef.current) {
        await supabase
          .from("cbo_classificacao_jobs")
          .update({ status: "pausado" })
          .eq("id", activeJob.id);
      }

      toast({
        title: cancelarTudoRef.current ? "Classificação interrompida" : "Classificação concluída",
        description: `Lotes: ${acc.lotes} · Processados: ${acc.processados} · A:${acc.alta} M:${acc.media} B:${acc.baixa}`,
      });
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      if (activeJob?.id) {
        await supabase
          .from("cbo_classificacao_jobs")
          .update({ status: "pausado", ultimo_erro: String(err?.message || err).slice(0, 500) })
          .eq("id", activeJob.id);
      }
      toast({
        title: "Erro no processamento em background",
        description: err?.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setClassificandoTudo(false);
    }
  }

  async function descartarJob() {
    if (!jobId) return;
    await supabase
      .from("cbo_classificacao_jobs")
      .update({ status: "concluido", finalizado_em: new Date().toISOString() })
      .eq("id", jobId);
    setJobId(null);
    setJobIniciadoEm(null);
    setProgressoTudo(null);
    toast({ title: "Job descartado" });
  }

  async function confirmar(agrupado: Agrupado, sug: Sugestao) {
    setConfirmando(true);
    try {
      // Atualiza candidato
      const up1 = await supabase
        .from("candidatos")
        .update({
          cbo_codigo: sug.cbo_codigo,
          cbo_titulo: sug.cbo_titulo,
          origem_cbo: "ia_confirmado",
        })
        .eq("id", agrupado.candidato.id);
      if (up1.error) throw up1.error;

      // Marca sugestão escolhida como confirmada
      const up2 = await supabase
        .from("candidato_cbo_sugestoes")
        .update({ status: "confirmado" })
        .eq("id", sug.id);
      if (up2.error) throw up2.error;

      // Marca as outras pendentes do mesmo candidato como rejeitadas
      await supabase
        .from("candidato_cbo_sugestoes")
        .update({ status: "rejeitado" })
        .eq("candidato_id", agrupado.candidato.id)
        .eq("status", "pendente")
        .neq("id", sug.id);

      toast({ title: "CBO confirmado", description: `${sug.cbo_codigo} — ${sug.cbo_titulo}` });
      setSelecionada(null);
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      toast({ title: "Erro ao confirmar", description: err?.message || "Tente novamente.", variant: "destructive" });
    } finally {
      setConfirmando(false);
    }
  }

  async function rejeitarTudo(agrupado: Agrupado) {
    setExecutandoRejeicao(true);
    try {
      const up = await supabase
        .from("candidato_cbo_sugestoes")
        .update({ status: "rejeitado" })
        .eq("candidato_id", agrupado.candidato.id)
        .eq("status", "pendente");
      if (up.error) throw up.error;
      toast({ title: "Sugestões rejeitadas" });
      setRejeitando(null);
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      toast({ title: "Erro ao rejeitar", description: err?.message, variant: "destructive" });
    } finally {
      setExecutandoRejeicao(false);
    }
  }

  async function buscarCbo(q: string) {
    setCboBusca(q);
    if (q.trim().length < 2) {
      setCboResultados([]);
      return;
    }
    setBuscandoCbo(true);
    const isNum = /^\d+$/.test(q.trim());
    let query = supabase.from("cbos_ref").select("codigo, titulo").limit(15);
    if (isNum) {
      query = query.ilike("codigo", `${q.trim()}%`);
    } else {
      query = query.ilike("titulo", `%${q.trim()}%`);
    }
    const { data } = await query;
    setCboResultados((data as any) || []);
    setBuscandoCbo(false);
  }

  async function aplicarEdicaoManual(agrupado: Agrupado, codigo: string, titulo: string) {
    setConfirmando(true);
    try {
      const up1 = await supabase
        .from("candidatos")
        .update({ cbo_codigo: codigo, cbo_titulo: titulo, origem_cbo: "manual" })
        .eq("id", agrupado.candidato.id);
      if (up1.error) throw up1.error;

      await supabase
        .from("candidato_cbo_sugestoes")
        .update({ status: "rejeitado" })
        .eq("candidato_id", agrupado.candidato.id)
        .eq("status", "pendente");

      toast({ title: "CBO gravado manualmente", description: `${codigo} — ${titulo}` });
      setEditandoFor(null);
      setCboBusca("");
      setCboResultados([]);
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      toast({ title: "Erro ao gravar", description: err?.message, variant: "destructive" });
    } finally {
      setConfirmando(false);
    }
  }

  async function confirmarLoteAlta() {
    const alvos = linhas.filter((l) => l.principal.confianca === "alta");
    if (alvos.length === 0) return;
    setExecutandoLote(true);
    try {
      for (const a of alvos) {
        await supabase
          .from("candidatos")
          .update({
            cbo_codigo: a.principal.cbo_codigo,
            cbo_titulo: a.principal.cbo_titulo,
            origem_cbo: "ia_confirmado",
          })
          .eq("id", a.candidato.id);
        await supabase
          .from("candidato_cbo_sugestoes")
          .update({ status: "confirmado" })
          .eq("id", a.principal.id);
        await supabase
          .from("candidato_cbo_sugestoes")
          .update({ status: "rejeitado" })
          .eq("candidato_id", a.candidato.id)
          .eq("status", "pendente");
      }
      toast({ title: "Lote confirmado", description: `${alvos.length} candidatos atualizados.` });
      setLoteAberto(false);
      await Promise.all([carregarKpis(), carregarLista()]);
    } catch (err: any) {
      toast({ title: "Erro no lote", description: err?.message, variant: "destructive" });
    } finally {
      setExecutandoLote(false);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !autorizado) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div>
          <ShieldCheck className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
          <p className="font-medium">Acesso restrito à Secretaria e Admin.</p>
          <Button asChild variant="link" className="mt-2">
            <Link to="/">Voltar</Link>
          </Button>
        </div>
      </div>
    );
  }

  const altasNaLista = linhas.filter((l) => l.principal.confianca === "alta").length;

  return (
    <div className="min-h-screen bg-muted/30 safe-area-bottom">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background border-b">
        <div className="px-4 py-3 flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="shrink-0">
            <Link to="/secretaria"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold leading-tight truncate">Classificação de CBO</h1>
            <p className="text-xs text-muted-foreground leading-tight">
              A IA sugere a ocupação a partir do histórico. A Secretaria confirma.
              <span className="hidden sm:inline"> IA informa, Secretaria decide.</span>
            </p>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-5xl mx-auto space-y-4">
        {/* KPIs */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Sem CBO" value={kpis.semCbo} loading={loadingKpis} icon={<AlertTriangle className="h-4 w-4 text-orange-600" />} />
          <KpiCard label="Pendentes IA" value={kpis.pendentes} loading={loadingKpis} icon={<Sparkles className="h-4 w-4 text-primary" />} />
          <KpiCard label="Confirmadas" value={kpis.confirmadas} loading={loadingKpis} icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} />
          <KpiCard
            label="Confiança das pendentes"
            loading={loadingKpis}
            customValue={
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-600" />A {kpis.alta}</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />M {kpis.media}</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-600" />B {kpis.baixa}</span>
              </div>
            }
          />
        </section>

        {/* Ações */}
        <Card>
          <CardContent className="p-4 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              A IA processa em lotes para controlar custo e tempo.
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button onClick={classificarComIA} disabled={enriquecendo} className="gap-2">
                {enriquecendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Classificar próximos 20 com IA
              </Button>
              {!classificandoTudo ? (
                <Button
                  variant="outline"
                  onClick={classificarTudoEmBackground}
                  disabled={enriquecendo}
                  className="gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  {jobId ? "Retomar classificação em background" : "Classificar TODOS em background"}
                </Button>
              ) : (
                <Button
                  variant="destructive"
                  onClick={() => { cancelarTudoRef.current = true; }}
                  className="gap-2"
                >
                  <XCircle className="h-4 w-4" />
                  Pausar classificação
                </Button>
              )}
              {jobId && !classificandoTudo && (
                <Button variant="ghost" onClick={descartarJob} className="gap-2 text-muted-foreground">
                  <XCircle className="h-4 w-4" />
                  Descartar job
                </Button>
              )}
              {altasNaLista > 0 && (
                <Button variant="secondary" onClick={() => setLoteAberto(true)} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar {altasNaLista} de alta confiança
                </Button>
              )}
            </div>
          </CardContent>
          {(classificandoTudo || progressoTudo) && (
            <CardContent className="px-4 pb-4 pt-0">
              <div className="rounded-md border bg-muted/40 p-3 text-xs flex items-center gap-3 flex-wrap">
                {classificandoTudo && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                <span className="font-medium">
                  {classificandoTudo
                    ? "Processando em background…"
                    : jobId
                    ? "Job pausado — pronto para retomar"
                    : "Última execução em background"}
                </span>
                {progressoTudo && (
                  <span className="text-muted-foreground">
                    Lotes: <b>{progressoTudo.lotes}</b> · Processados: <b>{progressoTudo.processados}</b> ·
                    {" "}Alta: <b className="text-emerald-700">{progressoTudo.alta}</b> ·
                    {" "}Média: <b className="text-amber-700">{progressoTudo.media}</b> ·
                    {" "}Baixa: <b className="text-orange-700">{progressoTudo.baixa}</b>
                  </span>
                )}
                {jobIniciadoEm && (
                  <span className="text-muted-foreground">
                    · iniciado em {new Date(jobIniciadoEm).toLocaleString("pt-BR")}
                  </span>
                )}
                {classificandoTudo && (
                  <span className="text-muted-foreground">
                    Você pode continuar usando a página; pare a qualquer momento.
                  </span>
                )}
              </div>
            </CardContent>
          )}
        </Card>

        {/* Filtros */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <Tabs value={filtro} onValueChange={(v) => setFiltro(v as any)}>
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="baixa_media">Baixa/Média</TabsTrigger>
                <TabsTrigger value="alta">Alta</TabsTrigger>
                <TabsTrigger value="todas">Todas</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, código ou título…"
                className="pl-9"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Lista */}
        <section className="space-y-3">
          {loadingLista ? (
            <>
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </>
          ) : linhasFiltradas.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Nenhuma sugestão pendente neste filtro. Clique em <strong>Classificar próximos 20 com IA</strong> para gerar mais.
              </CardContent>
            </Card>
          ) : (
            linhasFiltradas.map((l) => (
              <SugestaoCard
                key={l.principal.id}
                agrupado={l}
                onConfirmar={(sug) => setSelecionada({ agrupado: l, sugestao: sug })}
                onEditar={() => setEditandoFor(l)}
                onRejeitar={() => setRejeitando(l)}
              />
            ))
          )}
        </section>
      </main>

      {/* Dialog confirmar */}
      <AlertDialog open={!!selecionada} onOpenChange={(o) => !o && setSelecionada(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar CBO</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <div><strong>Candidato:</strong> {selecionada?.agrupado.candidato.nome_completo}</div>
                <div><strong>Código:</strong> {selecionada?.sugestao.cbo_codigo}</div>
                <div><strong>Título:</strong> {selecionada?.sugestao.cbo_titulo}</div>
                <p className="text-muted-foreground">
                  Isso grava o CBO oficial do candidato e marca a origem como <em>ia_confirmado</em>.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={confirmando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={confirmando}
              onClick={(e) => {
                e.preventDefault();
                if (selecionada) confirmar(selecionada.agrupado, selecionada.sugestao);
              }}
            >
              {confirmando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog rejeitar */}
      <AlertDialog open={!!rejeitando} onOpenChange={(o) => !o && setRejeitando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rejeitar sugestões</AlertDialogTitle>
            <AlertDialogDescription>
              Todas as sugestões pendentes de {rejeitando?.candidato.nome_completo} serão marcadas como rejeitadas.
              O CBO oficial do candidato não é alterado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={executandoRejeicao}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={executandoRejeicao}
              onClick={(e) => {
                e.preventDefault();
                if (rejeitando) rejeitarTudo(rejeitando);
              }}
            >
              {executandoRejeicao ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Rejeitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog edição manual */}
      <Dialog open={!!editandoFor} onOpenChange={(o) => { if (!o) { setEditandoFor(null); setCboBusca(""); setCboResultados([]); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar CBO manualmente</DialogTitle>
            <DialogDescription>
              Busque por código (6 dígitos) ou título na base oficial.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Ex.: 724315 ou soldador"
                className="pl-9"
                value={cboBusca}
                onChange={(e) => buscarCbo(e.target.value)}
                autoFocus
              />
            </div>
            <ScrollArea className="max-h-64 border rounded-md">
              {buscandoCbo ? (
                <div className="p-4 text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Buscando…
                </div>
              ) : cboResultados.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">
                  {cboBusca.trim().length < 2 ? "Digite pelo menos 2 caracteres." : "Nenhum resultado."}
                </div>
              ) : (
                <ul className="divide-y">
                  {cboResultados.map((r) => (
                    <li key={r.codigo}>
                      <button
                        type="button"
                        disabled={confirmando}
                        onClick={() => editandoFor && aplicarEdicaoManual(editandoFor, r.codigo, r.titulo)}
                        className="w-full text-left p-3 hover:bg-muted text-sm flex items-start gap-2"
                      >
                        <Badge variant="outline" className="font-mono text-[10px]">{r.codigo}</Badge>
                        <span className="flex-1">{r.titulo}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditandoFor(null)} disabled={confirmando}>Cancelar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog lote alta */}
      <Dialog open={loteAberto} onOpenChange={setLoteAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar em lote (alta confiança)</DialogTitle>
            <DialogDescription>
              Os {altasNaLista} candidatos abaixo terão o CBO sugerido gravado como oficial.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-64 border rounded-md">
            <ul className="divide-y">
              {linhas.filter((l) => l.principal.confianca === "alta").map((l) => (
                <li key={l.principal.id} className="p-3 text-sm">
                  <div className="font-medium truncate">{l.candidato.nome_completo}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-mono">{l.principal.cbo_codigo}</span> — {l.principal.cbo_titulo}
                  </div>
                </li>
              ))}
            </ul>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLoteAberto(false)} disabled={executandoLote}>Cancelar</Button>
            <Button onClick={confirmarLoteAlta} disabled={executandoLote} className="gap-2">
              {executandoLote ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Confirmar lote
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KpiCard({
  label, value, loading, icon, customValue,
}: { label: string; value?: number; loading: boolean; icon?: React.ReactNode; customValue?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
          {icon}
          <span className="truncate">{label}</span>
        </div>
        {loading ? (
          <Skeleton className="h-6 w-16" />
        ) : customValue ? (
          customValue
        ) : (
          <div className="text-xl sm:text-2xl font-semibold">{value?.toLocaleString("pt-BR")}</div>
        )}
      </CardContent>
    </Card>
  );
}

function SugestaoCard({
  agrupado, onConfirmar, onEditar, onRejeitar,
}: {
  agrupado: Agrupado;
  onConfirmar: (sug: Sugestao) => void;
  onEditar: () => void;
  onRejeitar: () => void;
}) {
  const { candidato, principal, alternativas } = agrupado;
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base truncate">{candidato.nome_completo || "—"}</CardTitle>
            <CardDescription className="text-xs">
              {candidato.escolaridade || "Escolaridade não informada"}
            </CardDescription>
          </div>
          <ConfiancaBadge c={principal.confianca} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Sugestão principal */}
        <div className="rounded-lg border bg-muted/40 p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="font-mono">{principal.cbo_codigo}</Badge>
            <span className="font-medium">{principal.cbo_titulo}</span>
          </div>
          {principal.justificativa && (
            <p className="text-xs text-muted-foreground mt-2 italic">"{principal.justificativa}"</p>
          )}
        </div>

        {/* Campos-fonte */}
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          <FonteBox icon={<Briefcase className="h-3.5 w-3.5" />} label="Experiência" value={candidato.experiencia_profissional} />
          <FonteBox icon={<BookOpen className="h-3.5 w-3.5" />} label="Cursos técnicos" value={candidato.cursos_tecnicos} />
          <FonteBox icon={<GraduationCap className="h-3.5 w-3.5" />} label="Escolaridade" value={candidato.escolaridade} />
          <FonteBox icon={<Search className="h-3.5 w-3.5" />} label="Área desejada" value={candidato.area_atuacao_desejada} muted />
        </div>

        {/* Alternativas */}
        {alternativas.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Alternativas:</div>
            <div className="flex flex-col gap-1.5">
              {alternativas.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onConfirmar(a)}
                  className="text-left rounded-md border px-2.5 py-2 hover:bg-muted text-xs flex items-center gap-2"
                >
                  <Badge variant="outline" className="font-mono text-[10px]">{a.cbo_codigo}</Badge>
                  <span className="flex-1 truncate">{a.cbo_titulo}</span>
                  <ConfiancaBadge c={a.confianca} />
                </button>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Ações */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button size="sm" className="gap-1" onClick={() => onConfirmar(principal)}>
            <CheckCircle2 className="h-4 w-4" /> Confirmar
          </Button>
          <Button size="sm" variant="outline" className="gap-1" onClick={onEditar}>
            <Pencil className="h-4 w-4" /> Editar
          </Button>
          <Button size="sm" variant="outline" className="gap-1 col-span-2 sm:col-span-1" onClick={onRejeitar}>
            <XCircle className="h-4 w-4" /> Rejeitar
          </Button>
          <div className="hidden sm:block" />
        </div>
      </CardContent>
    </Card>
  );
}

function FonteBox({ icon, label, value, muted }: { icon: React.ReactNode; label: string; value: string | null; muted?: boolean }) {
  return (
    <div className={`rounded-md border p-2 ${muted ? "opacity-70" : ""}`}>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground mb-0.5">
        {icon}<span>{label}</span>
      </div>
      <div className="text-xs whitespace-pre-wrap break-words line-clamp-4">
        {value && value.trim().length > 0 ? value : <span className="text-muted-foreground italic">—</span>}
      </div>
    </div>
  );
}