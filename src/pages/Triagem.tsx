import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import { Loader2, MapPin, GraduationCap, Briefcase, Target, AlertTriangle, ChevronDown, ChevronUp, MessageCircle, User, Eye, FileText } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Link, Navigate } from "react-router-dom";

type Vaga = {
  id: string;
  titulo: string;
  cbo_titulo: string | null;
  nivel: string | null;
  bairro: string | null;
  endereco_trabalho: string | null;
  vetores_match: any;
};

type LinhaTriagem = {
  candidato_id: string;
  nome: string;
  telefone: string | null;
  cbo_codigo: string | null;
  cbo_titulo: string | null;
  escolaridade: string | null;
  distancia_km: number | null;
  score_objetivo: number;
  partes_objetivas: { escolaridade: number; experiencia: number; distancia: number; disponibilidade: number };
  score_comportamental: number | null;
  score_consolidado: number;
  estado: "completo" | "preliminar" | "alerta";
  alertas: string[];
  perfil_candidato: any;
  ja_convidado: boolean;
  status_convite: string | null;
  tem_perfil: boolean;
  relevancia_ocupacional: number | null;
  secao: "no_perfil" | "fora_perfil" | "cbo_pendente";
};

type PerfilAlvo = {
  peso_d: number; peso_i: number; peso_s: number; peso_c: number; arquetipo: string | null;
};

const ALERTA_LABEL: Record<string, string> = {
  distancia_acima_do_maximo: "Distância acima do máximo configurado",
  eliminatorio_nao_atendido: "Critério eliminatório não atendido",
};

export default function Triagem() {
  const { user, roles, loading } = useAuth();
  const [vagas, setVagas] = useState<Vaga[]>([]);
  const [vagaId, setVagaId] = useState<string | null>(null);
  const [vaga, setVaga] = useState<Vaga | null>(null);
  const [perfilAlvo, setPerfilAlvo] = useState<PerfilAlvo | null>(null);
  const [linhas, setLinhas] = useState<LinhaTriagem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [progressoCarregamento, setProgressoCarregamento] = useState<{ carregados: number; concluido: boolean } | null>(null);
  const [busca, setBusca] = useState("");
  const [distMax, setDistMax] = useState<number>(50);
  const [soCompletos, setSoCompletos] = useState(false);
  // Filtros aplicados (separados dos campos do form) — só mudam ao clicar "Aplicar"
  // ou pressionar Enter. Evita refetch a cada tecla com base grande.
  const [filtrosAplicados, setFiltrosAplicados] = useState<{ busca: string; distMax: number; soCompletos: boolean }>(
    { busca: "", distMax: 50, soCompletos: false }
  );
  const [expandido, setExpandido] = useState<string | null>(null);
  const [dadosCadastro, setDadosCadastro] = useState<Record<string, any> | null>(null);
  const [carregandoDados, setCarregandoDados] = useState<string | null>(null);
  const [convidandoLote, setConvidandoLote] = useState(false);
  const [convidandoId, setConvidandoId] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<{ candidato_id: string; nome: string; telefone: string | null } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [dialogVagaOpen, setDialogVagaOpen] = useState(false);
  const [vagaCompleta, setVagaCompleta] = useState<Record<string, any> | null>(null);
  const [carregandoVaga, setCarregandoVaga] = useState(false);
  const [verificandoInv, setVerificandoInv] = useState(false);
  const [violacoes, setVioloes] = useState<Array<{ candidato_id: string; nome: string; regra: string; cbo_codigo: string | null; relevancia_ocupacional: number | null; secao: string }> | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("vagas")
        .select("id, titulo, cbo_titulo, nivel, bairro, endereco_trabalho, vetores_match")
        .in("status", ["aberta", "ativa"])
        .order("criado_em", { ascending: false })
        .limit(50);
      setVagas(data || []);
    })();
  }, []);

  useEffect(() => {
    if (!vagaId) { setVaga(null); setPerfilAlvo(null); setLinhas([]); return; }
    setVioloes(null);
    const v = vagas.find(x => x.id === vagaId) || null;
    setVaga(v);
    (async () => {
      const { data: alvo } = await supabase
        .from("perfil_comportamental_vaga")
        .select("peso_d, peso_i, peso_s, peso_c, arquetipo")
        .eq("vaga_id", vagaId)
        .maybeSingle();
      setPerfilAlvo(alvo as any);
      await carregarTriagem(vagaId, filtrosAplicados);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vagaId, filtrosAplicados]);

  async function carregarTriagem(
    id: string,
    filtros: { busca: string; distMax: number; soCompletos: boolean }
  ) {
    setLoadingList(true);
    setLinhas([]);
    setProgressoCarregamento({ carregados: 0, concluido: false });
    const PAGINA = 1000;
    const acumulado: any[] = [];
    let offset = 0;
    const termo = filtros.busca.trim();
    // Escapa vírgulas e parênteses que quebrariam a sintaxe .or() do PostgREST.
    const seguro = termo.replace(/[(),]/g, " ");
    try {
      // Busca paginada recursiva: contorna o teto de 1000 linhas do PostgREST.
      // O RPC já ordena por seção e score, então concatenar páginas preserva a ordem.
      // Filtros são aplicados no servidor para reduzir a lista antes da paginação.
      // eslint-disable-next-line no-constant-condition
      while (true) {
        let q = supabase.rpc("triagem_vaga", { p_vaga_id: id });
        if (termo) {
          // busca por nome OU ocupação (cbo_titulo) — case-insensitive
          q = q.or(`nome.ilike.%${seguro}%,cbo_titulo.ilike.%${seguro}%`);
        }
        if (filtros.distMax < 100) {
          // mantém candidatos sem distância calculada (null) visíveis
          q = q.or(`distancia_km.lte.${filtros.distMax},distancia_km.is.null`);
        }
        if (filtros.soCompletos) {
          q = q.eq("estado", "completo");
        }
        const { data, error } = await q.range(offset, offset + PAGINA - 1);
        if (error) throw error;
        const lote = (data as any[]) || [];
        acumulado.push(...lote);
        setLinhas([...acumulado]);
        setProgressoCarregamento({ carregados: acumulado.length, concluido: false });
        if (lote.length < PAGINA) break;
        offset += PAGINA;
      }
      setProgressoCarregamento({ carregados: acumulado.length, concluido: true });
    } catch (e: any) {
      toast({ title: "Erro ao carregar triagem", description: e.message, variant: "destructive" });
      setLinhas([]);
      setProgressoCarregamento(null);
    } finally {
      setLoadingList(false);
    }
  }

  async function carregarDadosVaga(id: string) {
    setCarregandoVaga(true);
    const { data, error } = await supabase
      .from("vagas")
      .select("*, empresas(nome)")
      .eq("id", id)
      .single();
    setCarregandoVaga(false);
    if (error) {
      toast({ title: "Erro ao carregar vaga", description: error.message, variant: "destructive" });
      setVagaCompleta(null);
    } else {
      setVagaCompleta(data);
      setDialogVagaOpen(true);
    }
  }

  async function verificarInvariantes() {
    if (!vagaId) return;
    setVerificandoInv(true);
    const { data, error } = await supabase.rpc("verificar_triagem_secoes", { p_vaga_id: vagaId });
    setVerificandoInv(false);
    if (error) {
      toast({ title: "Erro ao verificar invariantes", description: error.message, variant: "destructive" });
      return;
    }
    const lista = (data as any[]) || [];
    setVioloes(lista);
    if (lista.length === 0) {
      toast({ title: "Invariantes OK", description: "Nenhuma violação encontrada nas seções de triagem." });
    } else {
      toast({ title: `${lista.length} violação(ões) encontrada(s)`, description: "Veja o alerta acima da lista.", variant: "destructive" });
    }
  }

  async function carregarDadosCandidato(candidato_id: string) {
    setCarregandoDados(candidato_id);
    const { data, error } = await supabase
      .from("candidatos")
      .select("*")
      .eq("id", candidato_id)
      .single();
    setCarregandoDados(null);
    if (error) {
      toast({ title: "Erro ao carregar dados do candidato", description: error.message, variant: "destructive" });
      setDadosCadastro(null);
    } else {
      setDadosCadastro(data);
    }
  }

  // Filtros já são aplicados no servidor — exibimos linhas direto.
  const filtradas = linhas;

  const filtrosPendentes =
    busca !== filtrosAplicados.busca ||
    distMax !== filtrosAplicados.distMax ||
    soCompletos !== filtrosAplicados.soCompletos;

  function aplicarFiltros() {
    setFiltrosAplicados({ busca, distMax, soCompletos });
  }

  function limparFiltros() {
    setBusca("");
    setDistMax(100);
    setSoCompletos(false);
    setFiltrosAplicados({ busca: "", distMax: 100, soCompletos: false });
  }

  const kpis = useMemo(() => ({
    total: linhas.length,
    completos: linhas.filter(l => l.estado === "completo").length,
    preliminares: linhas.filter(l => l.estado === "preliminar").length,
    alertas: linhas.filter(l => l.estado === "alerta").length,
  }), [linhas]);

  async function sugerirConvite(candidato_id: string) {
    if (!vagaId || !user) return;
    setConvidandoId(candidato_id);
    const { error } = await supabase.from("convites_perfil").upsert({
      candidato_id, vaga_id: vagaId, status: "sugerido",
      canal: "whatsapp", sugerido_por: user.id, sugerido_em: new Date().toISOString(),
    }, { onConflict: "candidato_id,vaga_id" });
    setConvidandoId(null);
    if (error) {
      toast({ title: "Não foi possível registrar o convite", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Convite sugerido", description: "Clique em \"Confirmar e enviar\" para disparar o WhatsApp." });
      await carregarTriagem(vagaId, filtrosAplicados);
    }
  }

  function abrirConfirmacao(l: LinhaTriagem) {
    setConfirmacao({ candidato_id: l.candidato_id, nome: l.nome, telefone: l.telefone });
  }

  async function confirmarEEnviar() {
    if (!confirmacao || !vagaId || !user) return;
    setEnviando(true);
    try {
      // 1) garante registro do convite e marca confirmado
      const { data: upserted, error: upErr } = await supabase
        .from("convites_perfil")
        .upsert({
          candidato_id: confirmacao.candidato_id, vaga_id: vagaId,
          status: "confirmado", canal: "whatsapp",
          sugerido_por: user.id, sugerido_em: new Date().toISOString(),
          confirmado_por: user.id, confirmado_em: new Date().toISOString(),
        }, { onConflict: "candidato_id,vaga_id" })
        .select("id")
        .single();
      if (upErr || !upserted) throw new Error(upErr?.message || "Falha ao confirmar");

      // 2) dispara edge function
      const { data, error } = await supabase.functions.invoke("enviar-convite-perfil", {
        body: { convite_id: upserted.id },
      });
      if (error) throw new Error(error.message);
      if ((data as any)?.error) throw new Error((data as any).error);

      toast({
        title: (data as any)?.mock ? "Convite registrado (modo simulação)" : "WhatsApp enviado",
        description: (data as any)?.mock
          ? "Twilio não configurado — mensagem registrada sem envio real."
          : `Mensagem entregue à Twilio (sid: ${(data as any)?.sid?.slice(0, 10) || "—"}…)`,
      });
      setConfirmacao(null);
      await carregarTriagem(vagaId, filtrosAplicados);
    } catch (e: any) {
      toast({ title: "Falha no envio", description: e.message, variant: "destructive" });
    } finally {
      setEnviando(false);
    }
  }

  async function sugerirLotePreliminares() {
    if (!vagaId || !user) return;
    const alvo = filtradas.filter(l => l.estado === "preliminar" && !l.ja_convidado).slice(0, 20);
    if (!alvo.length) {
      toast({ title: "Sem candidatos preliminares para convidar", description: "Todos os preliminares do topo já foram convidados." });
      return;
    }
    setConvidandoLote(true);
    const rows = alvo.map(a => ({
      candidato_id: a.candidato_id, vaga_id: vagaId, status: "sugerido",
      canal: "whatsapp", sugerido_por: user.id, sugerido_em: new Date().toISOString(),
    }));
    const { error } = await supabase.from("convites_perfil").upsert(rows, { onConflict: "candidato_id,vaga_id" });
    setConvidandoLote(false);
    if (error) {
      toast({ title: "Falha no lote", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `${alvo.length} convites sugeridos`, description: "Aguardando confirmação humana para enviar." });
      await carregarTriagem(vagaId, filtrosAplicados);
    }
  }

  if (loading) return <div className="p-6 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Carregando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes("secretaria") && !roles.includes("admin")) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Triagem de Vagas</h1>
          <p className="text-sm text-muted-foreground">
            O perfil comportamental enriquece a decisão, mas nunca impede o candidato de aparecer.
            <span className="font-medium text-foreground"> IA informa, Secretaria decide.</span>
          </p>
        </header>

        {/* Seletor de vaga */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Vagas abertas</CardTitle>
          </CardHeader>
          <CardContent>
            {vagas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma vaga ativa encontrada.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {vagas.map(v => (
                  <Button
                    key={v.id}
                    size="sm"
                    variant={vagaId === v.id ? "default" : "outline"}
                    onClick={() => setVagaId(v.id)}
                  >
                    {v.titulo}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {vaga && (
          <Card>
            <CardHeader className="pb-3 flex flex-row items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base">{vaga.titulo}</CardTitle>
                <CardDescription className="space-y-1">
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {vaga.cbo_titulo && <span className="inline-flex items-center gap-1"><Briefcase className="h-3 w-3" />{vaga.cbo_titulo}</span>}
                    {vaga.nivel && <span className="inline-flex items-center gap-1"><GraduationCap className="h-3 w-3" />{vaga.nivel}</span>}
                    {(vaga.bairro || vaga.endereco_trabalho) && (
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{vaga.bairro || vaga.endereco_trabalho}</span>
                    )}
                  </div>
                  {vaga.vetores_match?.eliminatorios?.length ? (
                    <div className="text-xs">
                      <span className="font-medium">Eliminatórios:</span>{" "}
                      {vaga.vetores_match.eliminatorios.join(", ")}
                    </div>
                  ) : null}
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => carregarDadosVaga(vaga.id)}
                  disabled={carregandoVaga}
                >
                  {carregandoVaga ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4 mr-1" />}
                  Ver vaga
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={verificarInvariantes}
                  disabled={verificandoInv}
                >
                  {verificandoInv ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-1" />}
                  Verificar invariantes
                </Button>
              </div>
            </CardHeader>
            {perfilAlvo && (
              <CardContent className="pt-0">
                <div className="text-xs font-medium mb-2">Perfil comportamental-alvo (DISC)</div>
                <div className="grid grid-cols-4 gap-3">
                  {(["d","i","s","c"] as const).map(k => {
                    const v = (perfilAlvo as any)[`peso_${k}`] || 0;
                    return (
                      <div key={k} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium uppercase">{k}</span>
                          <span className="text-muted-foreground">{v}/5</span>
                        </div>
                        <Progress value={(v / 5) * 100} className="h-1.5" />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            )}
          </Card>
        )}

        {vagaId && (
          <>
            {violacoes && violacoes.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{violacoes.length} violação(ões) de invariantes</AlertTitle>
                <AlertDescription>
                  <ul className="mt-2 space-y-1 text-xs list-disc pl-4">
                    {violacoes.slice(0, 10).map((v, i) => (
                      <li key={i}>
                        <span className="font-medium">{v.regra}</span> — {v.nome}
                        {v.cbo_codigo ? ` · CBO ${v.cbo_codigo}` : " · sem CBO"}
                        {" · seção "}<span className="font-mono">{v.secao}</span>
                        {v.relevancia_ocupacional != null && ` · rel ${v.relevancia_ocupacional}`}
                      </li>
                    ))}
                    {violacoes.length > 10 && <li>… e mais {violacoes.length - 10}</li>}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            {violacoes && violacoes.length === 0 && (
              <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertTitle>Invariantes OK</AlertTitle>
                <AlertDescription>Nenhuma violação encontrada nas seções de triagem desta vaga.</AlertDescription>
              </Alert>
            )}
            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KPI label="Total" value={kpis.total} />
              <KPI label="Completos" value={kpis.completos} accent="text-emerald-600" />
              <KPI label="Preliminares" value={kpis.preliminares} accent="text-amber-600" />
              <KPI label="Alertas" value={kpis.alertas} accent="text-orange-600" />
            </div>
            {progressoCarregamento && (
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                {!progressoCarregamento.concluido && <Loader2 className="h-3 w-3 animate-spin" />}
                {progressoCarregamento.concluido
                  ? `${progressoCarregamento.carregados.toLocaleString("pt-BR")} candidatos carregados (paginação completa).`
                  : `Carregando candidatos em páginas… ${progressoCarregamento.carregados.toLocaleString("pt-BR")} até agora.`}
              </p>
            )}

            {/* Filtros */}
            <Card>
              <CardContent className="pt-4 space-y-3">
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Buscar (nome ou ocupação)</Label>
                    <Input
                      value={busca}
                      onChange={e => setBusca(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") aplicarFiltros(); }}
                      placeholder="ex: Maria, Soldador, Pedreiro"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Distância máxima: <strong>{distMax} km</strong></Label>
                    <Slider min={1} max={100} step={1} value={[distMax]} onValueChange={v => setDistMax(v[0])} />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <Checkbox id="completos" checked={soCompletos} onCheckedChange={v => setSoCompletos(!!v)} />
                    <Label htmlFor="completos" className="text-sm">Só perfil completo</Label>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    onClick={aplicarFiltros}
                    disabled={!filtrosPendentes || loadingList}
                  >
                    {loadingList && filtrosPendentes ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : null}
                    Aplicar filtros
                  </Button>
                  <Button variant="ghost" size="sm" onClick={limparFiltros} disabled={loadingList}>
                    Limpar
                  </Button>
                  {filtrosPendentes && (
                    <span className="text-xs text-amber-600">Filtros pendentes — clique em Aplicar.</span>
                  )}
                  <div className="flex-1" />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={sugerirLotePreliminares}
                    disabled={convidandoLote}
                  >
                    {convidandoLote && <Loader2 className="h-3 w-3 animate-spin mr-2" />}
                    Convidar preliminares do topo (até 20)
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Lista */}
            {loadingList ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
                <Loader2 className="h-4 w-4 animate-spin" /> Calculando ranking…
              </div>
            ) : filtradas.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">Nenhum candidato corresponde aos filtros.</CardContent></Card>
            ) : (
              <SecoesTriagem
                filtradas={filtradas}
                expandido={expandido}
                setExpandido={setExpandido}
                sugerirConvite={sugerirConvite}
                abrirConfirmacao={abrirConfirmacao}
                convidandoId={convidandoId}
                perfilAlvo={perfilAlvo}
                dadosCadastro={dadosCadastro}
                carregandoDados={carregandoDados}
                carregarDadosCandidato={carregarDadosCandidato}
                setDadosCadastro={setDadosCadastro}
              />
            )}
          </>
        )}
      </div>

      {/* Dialog de detalhes da vaga */}
      <Dialog open={dialogVagaOpen} onOpenChange={setDialogVagaOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle className="text-base">Detalhes da vaga</DialogTitle>
          </DialogHeader>
          <ScrollArea className="px-6 pb-6 max-h-[calc(80vh-4rem)]">
            {vagaCompleta ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">Empresa:</span> <span className="font-medium">{(vagaCompleta.empresas as any)?.nome || "—"}</span></div>
                  <div><span className="text-muted-foreground">Status:</span> <span className="font-medium">{vagaCompleta.status || "—"}</span></div>
                  <div><span className="text-muted-foreground">Área:</span> <span className="font-medium">{vagaCompleta.area || "—"}</span></div>
                  <div><span className="text-muted-foreground">Nível:</span> <span className="font-medium">{vagaCompleta.nivel || "—"}</span></div>
                  <div><span className="text-muted-foreground">Modalidade:</span> <span className="font-medium">{vagaCompleta.modalidade || "—"}</span></div>
                  <div><span className="text-muted-foreground">Quantidade:</span> <span className="font-medium">{vagaCompleta.quantidade_vagas ?? "—"}</span></div>
                  <div><span className="text-muted-foreground">CBO:</span> <span className="font-medium">{vagaCompleta.cbo_codigo ? `${vagaCompleta.cbo_codigo} — ${vagaCompleta.cbo_titulo || ""}` : (vagaCompleta.cbo_titulo || "—")}</span></div>
                  <div><span className="text-muted-foreground">Salário:</span> <span className="font-medium">{vagaCompleta.salario_faixa || "—"}</span></div>
                </div>

                {vagaCompleta.descricao && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Descrição</div>
                    <div className="text-muted-foreground whitespace-pre-wrap">{vagaCompleta.descricao}</div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">Endereço:</span> <span className="font-medium">{vagaCompleta.endereco_trabalho || "—"}</span></div>
                  <div><span className="text-muted-foreground">Bairro:</span> <span className="font-medium">{vagaCompleta.bairro || "—"}</span></div>
                </div>

                {vagaCompleta.beneficios?.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Benefícios</div>
                    <div className="flex flex-wrap gap-2">
                      {vagaCompleta.beneficios.map((b: string, i: number) => (
                        <Badge key={i} variant="secondary">{b}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {vagaCompleta.mensagem_empresa && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Mensagem da empresa</div>
                    <div className="text-muted-foreground whitespace-pre-wrap">{vagaCompleta.mensagem_empresa}</div>
                  </div>
                )}

                {vagaCompleta.dados_tecnicos && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Dados técnicos</div>
                    <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto">{JSON.stringify(vagaCompleta.dados_tecnicos, null, 2)}</pre>
                  </div>
                )}

                {vagaCompleta.perfil_tecnico && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Perfil técnico</div>
                    <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto">{JSON.stringify(vagaCompleta.perfil_tecnico, null, 2)}</pre>
                  </div>
                )}

                {vagaCompleta.perfil_comportamental && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Perfil comportamental</div>
                    <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto">{JSON.stringify(vagaCompleta.perfil_comportamental, null, 2)}</pre>
                  </div>
                )}

                {vagaCompleta.perfil_alvo_inferido && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Perfil alvo inferido</div>
                    <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto">{JSON.stringify(vagaCompleta.perfil_alvo_inferido, null, 2)}</pre>
                  </div>
                )}

                {vagaCompleta.observacoes_perfilamento && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">Observações de perfilamento</div>
                    <div className="text-muted-foreground whitespace-pre-wrap">{vagaCompleta.observacoes_perfilamento}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando dados da vaga…
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmacao} onOpenChange={(o) => !o && !enviando && setConfirmacao(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar envio de WhatsApp?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <div>
                  Vou enviar o convite de perfil comportamental para{" "}
                  <strong>{confirmacao?.nome}</strong>
                  {confirmacao?.telefone ? <> ({confirmacao.telefone})</> : null}.
                </div>
                <div className="text-muted-foreground">
                  A IA informa, a Secretaria decide. Esta ação dispara o envio real após sua confirmação.
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={enviando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmarEEnviar(); }} disabled={enviando}>
              {enviando && <Loader2 className="h-3 w-3 animate-spin mr-2" />}
              Confirmar e enviar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function KPI({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`text-2xl font-bold ${accent || ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function estadoStyles(estado: LinhaTriagem["estado"]) {
  if (estado === "completo") return { badge: "bg-emerald-100 text-emerald-700 border-emerald-200", label: "🟢 Match completo", scoreColor: "text-emerald-600" };
  if (estado === "alerta") return { badge: "bg-orange-100 text-orange-700 border-orange-200", label: "🟠 Alerta", scoreColor: "text-orange-600" };
  return { badge: "bg-amber-100 text-amber-800 border-amber-200", label: "🟡 Match preliminar", scoreColor: "text-amber-600" };
}

function SecaoBlock({
  titulo, descricao, cor, linhas, defaultOpen, render,
}: {
  titulo: string;
  descricao: React.ReactNode;
  cor: string;
  linhas: LinhaTriagem[];
  defaultOpen: boolean;
  render: (l: LinhaTriagem, idx: number) => JSX.Element;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full ${cor} shrink-0`} />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">
              {titulo} <span className="text-muted-foreground font-normal">({linhas.length})</span>
            </div>
            <div className="text-xs text-muted-foreground truncate">{descricao}</div>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
      </button>
      {open && (
        <div className="px-3 pb-3 pt-1 space-y-2">
          {linhas.length === 0 ? (
            <div className="text-xs text-muted-foreground py-4 text-center">Nenhum candidato nesta seção.</div>
          ) : (
            linhas.map((l, i) => render(l, i))
          )}
        </div>
      )}
    </Card>
  );
}

function SecoesTriagem({
  filtradas, expandido, setExpandido, sugerirConvite, abrirConfirmacao, convidandoId,
  perfilAlvo, dadosCadastro, carregandoDados, carregarDadosCandidato, setDadosCadastro,
}: {
  filtradas: LinhaTriagem[];
  expandido: string | null;
  setExpandido: (v: string | null) => void;
  sugerirConvite: (id: string) => void;
  abrirConfirmacao: (l: LinhaTriagem) => void;
  convidandoId: string | null;
  perfilAlvo: PerfilAlvo | null;
  dadosCadastro: Record<string, any> | null;
  carregandoDados: string | null;
  carregarDadosCandidato: (id: string) => void;
  setDadosCadastro: (v: any) => void;
}) {
  const noPerfil = filtradas.filter((l) => l.secao === "no_perfil");
  const foraPerfil = filtradas.filter((l) => l.secao === "fora_perfil");
  const pendentes = filtradas.filter((l) => l.secao === "cbo_pendente");

  const renderLinha = (l: LinhaTriagem, idx: number) => (
    <LinhaCard
      key={l.candidato_id}
      posicao={idx + 1}
      linha={l}
      aberto={expandido === l.candidato_id}
      onToggle={() => setExpandido(expandido === l.candidato_id ? null : l.candidato_id)}
      onSugerir={() => sugerirConvite(l.candidato_id)}
      onConfirmar={() => abrirConfirmacao(l)}
      sugerindo={convidandoId === l.candidato_id}
      perfilAlvo={perfilAlvo}
      dadosCadastro={dadosCadastro}
      carregandoDados={carregandoDados}
      onCarregarDados={() => carregarDadosCandidato(l.candidato_id)}
      mostrarDados={dadosCadastro?.id === l.candidato_id}
      onFecharDados={() => setDadosCadastro(null)}
    />
  );

  return (
    <div className="space-y-3">
      <SecaoBlock
        titulo="No perfil ocupacional"
        descricao="CBO do candidato compatível com o CBO da vaga (subgrupo, família ou ocupação exata)."
        cor="bg-emerald-500"
        linhas={noPerfil}
        defaultOpen
        render={renderLinha}
      />
      <SecaoBlock
        titulo="Fora do perfil ocupacional"
        descricao="Candidatos com CBO confirmado, mas com baixa relevância para esta vaga. Mantidos por inclusão."
        cor="bg-slate-400"
        linhas={foraPerfil}
        defaultOpen={false}
        render={renderLinha}
      />
      <SecaoBlock
        titulo="CBO pendente"
        descricao={
          <span>
            Sem CBO confirmado. <Link to="/triagem/cbo" className="underline text-primary">Classifique o CBO</Link> para avaliar o encaixe.
          </span>
        }
        cor="bg-amber-500"
        linhas={pendentes}
        defaultOpen={false}
        render={renderLinha}
      />
    </div>
  );
}

function LinhaCard({ posicao, linha, aberto, onToggle, onSugerir, onConfirmar, sugerindo, perfilAlvo, dadosCadastro, carregandoDados, onCarregarDados, mostrarDados, onFecharDados }: {
  posicao: number;
  linha: LinhaTriagem;
  aberto: boolean;
  onToggle: () => void;
  onSugerir: () => void;
  onConfirmar: () => void;
  sugerindo: boolean;
  perfilAlvo: PerfilAlvo | null;
  dadosCadastro: Record<string, any> | null;
  carregandoDados: string | null;
  onCarregarDados: () => void;
  mostrarDados: boolean;
  onFecharDados: () => void;
}) {
  const s = estadoStyles(linha.estado);
  const conviteLabel: Record<string, string> = {
    sugerido: "Convite sugerido",
    confirmado: "Convite confirmado",
    enviado: "Convite enviado",
    respondido: "Convite respondido",
    expirado: "Convite expirado",
  };
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <div className="text-xs text-muted-foreground w-6 text-right pt-1">#{posicao}</div>
          <div className={`text-3xl font-bold ${s.scoreColor} w-14 text-center`}>{linha.score_consolidado}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium truncate">{linha.nome}</span>
              <Badge variant="outline" className={s.badge}>{s.label}</Badge>
              {linha.status_convite && (
                <Badge variant="secondary" className="text-xs">{conviteLabel[linha.status_convite] || linha.status_convite}</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground flex flex-wrap gap-3 mt-1">
              {linha.cbo_titulo && <span>{linha.cbo_titulo}</span>}
              {linha.escolaridade && <span>{linha.escolaridade}</span>}
              {linha.distancia_km != null && <span>{linha.distancia_km} km</span>}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={mostrarDados ? onFecharDados : onCarregarDados}
              disabled={carregandoDados === linha.candidato_id}
              title={mostrarDados ? "Fechar dados do candidato" : "Ver dados do candidato"}
            >
              {carregandoDados === linha.candidato_id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mostrarDados ? (
                <Eye className="h-4 w-4" />
              ) : (
                <User className="h-4 w-4" />
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={onToggle}>
              {aberto ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {mostrarDados && dadosCadastro && (
          <PainelDadosCandidato dados={dadosCadastro} onFechar={onFecharDados} />
        )}

        {aberto && (
          <div className="mt-4 space-y-4 pl-9">
            {/* Camada objetiva */}
            <div>
              <div className="text-xs font-medium mb-2 flex items-center gap-1"><Target className="h-3 w-3" />Camada objetiva — subtotal {linha.score_objetivo}/100</div>
              <div className="grid grid-cols-4 gap-3">
                <BarLabel label="Escolaridade" value={linha.partes_objetivas?.escolaridade || 0} max={30} />
                <BarLabel label="Experiência" value={linha.partes_objetivas?.experiencia || 0} max={30} />
                <BarLabel label="Distância" value={linha.partes_objetivas?.distancia || 0} max={30} />
                <BarLabel label="Disponibilidade" value={linha.partes_objetivas?.disponibilidade || 0} max={10} />
              </div>
            </div>

            {/* Camada comportamental */}
            {linha.tem_perfil && linha.score_comportamental != null ? (
              <div>
                <div className="text-xs font-medium mb-2">Camada comportamental — fit {linha.score_comportamental}/100</div>
                <div className="grid grid-cols-4 gap-3">
                  {(["D","I","S","C"] as const).map(k => (
                    <BarLabel
                      key={k}
                      label={k}
                      value={Math.round(Number(linha.perfil_candidato?.[k] || 0))}
                      max={100}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-amber-400 bg-amber-50 rounded-md p-3 space-y-2">
                <div className="text-xs text-amber-900">
                  <strong>Perfil comportamental pendente.</strong> Score calculado só pela camada objetiva — não é baixa compatibilidade, é dado ausente.
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onSugerir}
                  disabled={sugerindo || linha.ja_convidado}
                  className="border-amber-400"
                >
                  {sugerindo && <Loader2 className="h-3 w-3 animate-spin mr-2" />}
                  <MessageCircle className="h-3 w-3 mr-1" />
                  {linha.ja_convidado ? "Convite já registrado" : "Convidar a completar (WhatsApp)"}
                </Button>
                {linha.ja_convidado && linha.status_convite === "sugerido" && (
                  <Button size="sm" onClick={onConfirmar} className="ml-2">
                    <MessageCircle className="h-3 w-3 mr-1" />
                    Confirmar e enviar agora
                  </Button>
                )}
                {!linha.ja_convidado && (
                  <Button size="sm" variant="default" onClick={onConfirmar} className="ml-2">
                    Confirmar e enviar direto
                  </Button>
                )}
              </div>
            )}

            {/* Alertas */}
            {linha.alertas.length > 0 && (
              <div className="border border-orange-300 bg-orange-50 rounded-md p-3 space-y-2">
                <div className="text-xs font-medium text-orange-900 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> Alertas
                </div>
                <ul className="text-xs text-orange-900 list-disc pl-4">
                  {linha.alertas.map(a => <li key={a}>{ALERTA_LABEL[a] || a}</li>)}
                </ul>
                <div className="text-xs text-orange-800 italic">
                  A decisão final é da Secretaria — o alerta informa, não elimina.
                </div>
              </div>
            )}

            {/* Ações */}
            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => toast({ title: "Marcado para contato", description: "Registro local — fluxo de encaminhamento será ligado em seguida." })}>
                Marcar para contato
              </Button>
              <Button size="sm" variant="outline" onClick={() => toast({ title: "Encaminhar à empresa", description: "Fluxo de encaminhamento será ligado em seguida." })}>
                Encaminhar à empresa
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PainelDadosCandidato({ dados, onFechar }: { dados: Record<string, any>; onFechar: () => void }) {
  const fmtData = (d: string | null) => {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString("pt-BR"); } catch { return d; }
  };
  const fmtBool = (v: boolean | null) => v === true ? "Sim" : v === false ? "Não" : "—";

  const bloco = (titulo: string, campos: { label: string; value: any }[]) => (
    <div className="space-y-1">
      <div className="text-xs font-semibold text-foreground">{titulo}</div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-xs">
        {campos.map((c, i) => (
          <div key={i}>
            <span className="text-muted-foreground">{c.label}:</span>{" "}
            <span className="font-medium">{c.value || "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mt-3 border rounded-md bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Dados do candidato</div>
        <Button variant="ghost" size="sm" onClick={onFechar}>Fechar</Button>
      </div>
      {bloco("Identificação", [
        { label: "Nome completo", value: dados.nome_completo },
        { label: "Como chamar", value: dados.como_chamar },
        { label: "Sexo", value: dados.sexo },
        { label: "Nascimento", value: fmtData(dados.data_nascimento) },
      ])}
      {bloco("Contato", [
        { label: "Telefone", value: dados.telefone },
        { label: "Telefone secundário", value: dados.telefone_secundario },
        { label: "E-mail", value: dados.email },
      ])}
      {bloco("Endereço", [
        { label: "Endereço", value: dados.endereco },
        { label: "Bairro", value: dados.bairro },
        { label: "Cidade", value: dados.cidade },
        { label: "CEP", value: dados.cep },
      ])}
      {bloco("Educação e qualificações", [
        { label: "Escolaridade", value: dados.escolaridade },
        { label: "Cursos técnicos", value: dados.cursos_tecnicos },
        { label: "Experiência profissional", value: dados.experiencia_profissional },
      ])}
      {bloco("Trabalho e interesses", [
        { label: "Área de atuação desejada", value: dados.area_atuacao_desejada },
        { label: "CBO", value: dados.cbo_titulo },
        { label: "CNH", value: dados.cnh },
        { label: "Idioma", value: dados.idioma },
        { label: "PCD", value: fmtBool(dados.is_pcd) },
      ])}
      {bloco("Situação atual", [
        { label: "Situação", value: dados.situacao_atual },
        { label: "Quer empreender", value: fmtBool(dados.quer_empreender) },
        { label: "Tem MEI", value: fmtBool(dados.tem_mei) },
        { label: "Interesse em curso", value: fmtBool(dados.interesse_curso) },
        { label: "Curso desejado", value: dados.curso_desejado },
      ])}
    </div>
  );
}

function BarLabel({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">{value}/{max}</span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}