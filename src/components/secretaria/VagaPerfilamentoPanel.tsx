import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, AlertTriangle, MapPin, Brain, Target, RefreshCw, Users, Plus, X, ShieldAlert, GraduationCap, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ARQUETIPOS, DISC_LABELS, BIG5_LABELS, DISC_TOOLTIPS, BIG5_TOOLTIPS,
  pesosDoArquetipo, getArquetipo,
  type PesosComportamentais, type DISCKey, type Big5Key,
} from "@/lib/comportamental";
import { HelpCircle, RotateCcw, Sliders } from "lucide-react";

interface Props {
  vagaId: string | null;
  onClose: () => void;
  /** Quando 'empresa', mostra botão Publicar vaga (status rascunho → aberta). Padrão: 'secretaria'. */
  role?: "empresa" | "secretaria" | "admin";
}

export function VagaPerfilamentoPanel({ vagaId, onClose, role = "secretaria" }: Props) {
  const qc = useQueryClient();
  const [pesoTec, setPesoTec] = useState(0.5);
  const [pesoCom, setPesoCom] = useState(0.3);
  const [pesoTer, setPesoTer] = useState(0.2);
  const [pesosAjustados, setPesosAjustados] = useState(false);
  const [editandoVetores, setEditandoVetores] = useState(false);
  const [elimDraft, setElimDraft] = useState<string[]>([]);
  const [desejDraft, setDesejDraft] = useState<string[]>([]);
  const [novoElim, setNovoElim] = useState("");
  const [novoDesej, setNovoDesej] = useState("");

  // Edição do perfil comportamental
  const [editandoComport, setEditandoComport] = useState(false);
  const [draftArquetipo, setDraftArquetipo] = useState<string>("executor");
  const [draftPesos, setDraftPesos] = useState<PesosComportamentais>(pesosDoArquetipo("executor"));
  const [sugerindoIA, setSugerindoIA] = useState(false);

  const { data: vaga, isLoading } = useQuery({
    enabled: !!vagaId,
    queryKey: ["vaga-perfil", vagaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("vagas").select("*, empresas(nome)").eq("id", vagaId!).single();
      if (error) throw error;
      // Prioriza pesos_match (escala 0-100 editável pela Secretaria); cai para pesos_sugeridos da IA
      if (!pesosAjustados) {
        const pm: any = (data as any).pesos_match;
        if (pm && (Number(pm.tecnico || 0) + Number(pm.comportamental || 0) + Number(pm.territorial || 0)) > 0) {
          const soma = Number(pm.tecnico) + Number(pm.comportamental) + Number(pm.territorial);
          setPesoTec(Number(pm.tecnico) / soma);
          setPesoCom(Number(pm.comportamental) / soma);
          setPesoTer(Number(pm.territorial) / soma);
        } else {
          const vt: any = data.vetores_match;
          if (vt?.pesos_sugeridos) {
            setPesoTec(Number(vt.pesos_sugeridos.tecnico) || 0.5);
            setPesoCom(Number(vt.pesos_sugeridos.comportamental) || 0.3);
            setPesoTer(Number(vt.pesos_sugeridos.territorial) || 0.2);
          }
        }
      }
      return data;
    },
  });

  const { data: matches, refetch: refetchMatches, isFetching: matchLoading } = useQuery({
    enabled: !!vagaId,
    queryKey: ["vaga-matches", vagaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scores_match_explicavel")
        .select("*, candidatos(nome_completo, telefone)")
        .eq("vaga_id", vagaId!)
        .order("score_total", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const { data: perfilComport, refetch: refetchComport } = useQuery({
    enabled: !!vagaId,
    queryKey: ["vaga-perfil-comportamental", vagaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfil_comportamental_vaga")
        .select("*")
        .eq("vaga_id", vagaId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const rePerfilar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke("perfilar-vaga", { body: { vaga_id: vagaId } });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dossiê da vaga gerado pela IA");
      qc.invalidateQueries({ queryKey: ["vaga-perfil", vagaId] });
    },
    onError: (e: any) => toast.error(e.message || "Erro ao gerar dossiê"),
  });

  const calcularMatches = useMutation({
    mutationFn: async () => {
      // Persiste pesos_match (escala 0-100) na vaga antes de calcular
      const t = Math.round(pesoTec * 100), c = Math.round(pesoCom * 100), te = Math.round(pesoTer * 100);
      await supabase.from("vagas").update({ pesos_match: { tecnico: t, comportamental: c, territorial: te } as any }).eq("id", vagaId!);
      const { error } = await supabase.functions.invoke("match-vaga-candidato", {
        body: { vaga_id: vagaId, pesos_override: { tecnico: pesoTec, comportamental: pesoCom, territorial: pesoTer } },
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pesos salvos e matches recalculados"); qc.invalidateQueries({ queryKey: ["vaga-perfil", vagaId] }); refetchMatches(); },
    onError: (e: any) => toast.error(e.message || "Erro ao calcular matches"),
  });

  const salvarVetores = useMutation({
    mutationFn: async () => {
      const vt: any = vaga?.vetores_match || {};
      const novo = { ...vt, eliminatorios: elimDraft, desejaveis: desejDraft };
      const { error } = await supabase.from("vagas").update({ vetores_match: novo as any }).eq("id", vagaId!);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Critérios atualizados");
      setEditandoVetores(false);
      qc.invalidateQueries({ queryKey: ["vaga-perfil", vagaId] });
    },
    onError: (e: any) => toast.error(e.message || "Erro ao salvar critérios"),
  });

  const publicarVaga = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("vagas").update({ status: "aberta" }).eq("id", vagaId!);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vaga publicada! Candidatos já podem se inscrever.");
      qc.invalidateQueries({ queryKey: ["vaga-perfil", vagaId] });
      qc.invalidateQueries({ queryKey: ["empresa-vagas"] });
    },
    onError: (e: any) => toast.error(e.message || "Erro ao publicar"),
  });

  const salvarComport = useMutation({
    mutationFn: async () => {
      const payload = {
        vaga_id: vagaId!,
        arquetipo: draftArquetipo,
        ...draftPesos,
      };
      const { error } = await supabase
        .from("perfil_comportamental_vaga")
        .upsert(payload, { onConflict: "vaga_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Perfil comportamental atualizado");
      setEditandoComport(false);
      refetchComport();
    },
    onError: (e: any) => toast.error(e?.message || "Erro ao salvar perfil"),
  });

  const iniciarEdicaoComport = () => {
    const arq = perfilComport?.arquetipo || "executor";
    setDraftArquetipo(arq);
    if (perfilComport) {
      setDraftPesos({
        peso_d: perfilComport.peso_d ?? 3,
        peso_i: perfilComport.peso_i ?? 3,
        peso_s: perfilComport.peso_s ?? 3,
        peso_c: perfilComport.peso_c ?? 3,
        peso_extroversao: perfilComport.peso_extroversao ?? 3,
        peso_agradabilidade: perfilComport.peso_agradabilidade ?? 3,
        peso_consciencia: perfilComport.peso_consciencia ?? 3,
        peso_neuroticismo: perfilComport.peso_neuroticismo ?? 3,
        peso_abertura: perfilComport.peso_abertura ?? 3,
      });
    } else {
      setDraftPesos(pesosDoArquetipo(arq));
    }
    setEditandoComport(true);
  };

  const trocarDraftArquetipo = (key: string) => {
    setDraftArquetipo(key);
    setDraftPesos(pesosDoArquetipo(key));
  };

  const ajustarDraftPeso = (campo: keyof PesosComportamentais, valor: number) => {
    setDraftPesos({ ...draftPesos, [campo]: Math.max(1, Math.min(5, valor)) });
  };

  const sugerirComportIA = async () => {
    if (!vaga?.titulo) return;
    setSugerindoIA(true);
    try {
      const { data, error } = await supabase.functions.invoke("sugerir-perfil-comportamental", {
        body: { titulo: vaga.titulo, descricao: vaga.descricao || "", area: vaga.area || "", nivel: vaga.nivel || "" },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const p = data?.perfil;
      if (!p) throw new Error("IA não retornou perfil");
      setDraftArquetipo(p.arquetipo);
      setDraftPesos({
        peso_d: p.peso_d, peso_i: p.peso_i, peso_s: p.peso_s, peso_c: p.peso_c,
        peso_extroversao: p.peso_extroversao,
        peso_agradabilidade: p.peso_agradabilidade,
        peso_consciencia: p.peso_consciencia,
        peso_neuroticismo: p.peso_neuroticismo,
        peso_abertura: p.peso_abertura,
      });
      toast.success(`IA sugeriu: ${p.arquetipo}. ${p.justificativa || ""}`);
    } catch (e: any) {
      toast.error(e?.message || "Erro ao consultar IA");
    } finally {
      setSugerindoIA(false);
    }
  };

  const iniciarEdicaoVetores = () => {
    const vt: any = vaga?.vetores_match || {};
    setElimDraft([...(vt.eliminatorios || [])]);
    setDesejDraft([...(vt.desejaveis || [])]);
    setEditandoVetores(true);
  };

  const normalizar = (campo: "tec" | "com" | "ter", v: number) => {
    setPesosAjustados(true);
    const outros = campo === "tec" ? [pesoCom, pesoTer] : campo === "com" ? [pesoTec, pesoTer] : [pesoTec, pesoCom];
    const restante = Math.max(0, 1 - v);
    const somaOutros = outros[0] + outros[1] || 1;
    const o1 = (outros[0] / somaOutros) * restante;
    const o2 = (outros[1] / somaOutros) * restante;
    if (campo === "tec") { setPesoTec(v); setPesoCom(o1); setPesoTer(o2); }
    else if (campo === "com") { setPesoCom(v); setPesoTec(o1); setPesoTer(o2); }
    else { setPesoTer(v); setPesoTec(o1); setPesoCom(o2); }
  };

  const perfil: any = vaga?.perfil_alvo_inferido;
  const vetores: any = vaga?.vetores_match;
  const classif: any = vaga?.classificacao_estrategica;
  const status = vaga?.perfilamento_status;
  const competencias: any[] = ((vaga as any)?.competencias as any[]) || [];
  const riscos: string[] = ((vaga as any)?.riscos as string[]) || [];
  const trilha: string[] = ((vaga as any)?.trilha_sugerida as string[]) || [];
  const podeEditarVetores = role === "empresa" || role === "secretaria" || role === "admin";
  const podePublicar = role === "empresa" && vaga?.status === "rascunho";

  return (
    <Dialog open={!!vagaId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-secondary" />
            Dossiê da vaga — {vaga?.titulo}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">A IA sugere — a decisão final é da empresa e da Secretaria.</p>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <Tabs defaultValue="perfil">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="perfil">Perfil</TabsTrigger>
              <TabsTrigger value="comportamental">Comportamental</TabsTrigger>
              <TabsTrigger value="competencias">Competências</TabsTrigger>
              <TabsTrigger value="vetores">Critérios & Pesos</TabsTrigger>
              <TabsTrigger value="matches">Matches ({matches?.length ?? 0})</TabsTrigger>
            </TabsList>

            <TabsContent value="perfil" className="space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={status === "gerado" ? "default" : "secondary"}>
                    {status === "gerado" ? "Dossiê gerado" : status === "revisado" ? "Revisado" : "Pendente"}
                  </Badge>
                  {vaga?.confianca_inferencia && (
                    <Badge variant="outline">Confiança: {vaga.confianca_inferencia}</Badge>
                  )}
                  {vaga?.cbo_codigo && (
                    <Badge variant="outline">CBO {vaga.cbo_codigo} — {vaga.cbo_titulo} {vaga.cbo_sugerido && "(sugerido)"}</Badge>
                  )}
                  <Badge variant={vaga?.status === "aberta" ? "default" : "secondary"}>
                    {vaga?.status === "aberta" ? "Publicada" : vaga?.status === "rascunho" ? "Rascunho" : vaga?.status}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => rePerfilar.mutate()} disabled={rePerfilar.isPending}>
                    {rePerfilar.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
                    {perfil ? "Re-gerar dossiê" : "Gerar dossiê"}
                  </Button>
                  {podePublicar && (
                    <Button size="sm" className="bg-secondary text-secondary-foreground hover:bg-secondary/90" onClick={() => publicarVaga.mutate()} disabled={publicarVaga.isPending}>
                      {publicarVaga.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
                      Publicar vaga
                    </Button>
                  )}
                </div>
              </div>

              {!perfil && (
                <Card><CardContent className="py-6 text-sm text-muted-foreground text-center">
                  Esta vaga ainda não tem dossiê. Clique em "Gerar dossiê" para a IA inferir o perfil ideal.
                </CardContent></Card>
              )}

              {perfil && (
                <>
                  <Card>
                    <CardContent className="pt-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold"><Brain className="h-4 w-4 text-primary" /> DISC Febracis (alvo)</div>
                      <div className="flex gap-2">
                        <Badge>{perfil.disc_dominante}</Badge>
                        <Badge variant="secondary">{perfil.disc_secundario}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground italic">Evidência: {perfil.disc_evidencia}</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold"><Target className="h-4 w-4 text-primary" /> Big Five (alvo 0-100)</div>
                      <div className="space-y-1.5">
                        {Object.entries(perfil.big_five_alvo || {}).map(([k, v]: any) => (
                          <div key={k} className="space-y-0.5">
                            <div className="flex justify-between text-xs">
                              <span className="capitalize">{k.replace(/_/g, " ")}</span>
                              <strong>{v}</strong>
                            </div>
                            <div className="h-2 bg-muted rounded overflow-hidden">
                              <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, Number(v)))}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground italic">Evidência: {perfil.big_five_evidencia}</p>
                    </CardContent>
                  </Card>

                  {classif && (
                    <Card>
                      <CardContent className="pt-4 space-y-2">
                        <div className="text-sm font-semibold">Classificação estratégica</div>
                        <div className="flex flex-wrap gap-1.5">
                          {classif.setor_estrategico && <Badge variant="outline">{classif.setor_estrategico}</Badge>}
                          {(classif.flag_inclusao || []).map((f: string) => <Badge key={f} className="bg-accent text-accent-foreground">{f}</Badge>)}
                        </div>
                        {classif.gatilho_trilha && <p className="text-xs"><strong>Trilha recomendada:</strong> {classif.gatilho_trilha}</p>}
                      </CardContent>
                    </Card>
                  )}

                  {vaga?.observacoes_perfilamento && (
                    <Card><CardContent className="pt-4 text-sm">
                      <strong>Observações para a Secretaria:</strong>
                      <p className="text-muted-foreground mt-1">{vaga.observacoes_perfilamento}</p>
                    </CardContent></Card>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="comportamental" className="space-y-3 mt-4">
              <Card><CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold flex items-center gap-2">
                      <Brain className="h-4 w-4 text-primary" /> Perfil Comportamental Alvo
                    </div>
                    <p className="text-xs text-muted-foreground">Arquétipo + pesos DISC (1-5) e Big Five (1-5) usados no matching.</p>
                  </div>
                  {!editandoComport && podeEditarVetores && (
                    <Button size="sm" variant="outline" onClick={iniciarEdicaoComport}>Editar</Button>
                  )}
                </div>

                {!editandoComport && (
                  <>
                    {perfilComport ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className="text-base py-1 px-3">
                            {getArquetipo(perfilComport.arquetipo || "executor").icon} {getArquetipo(perfilComport.arquetipo || "executor").label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{getArquetipo(perfilComport.arquetipo || "executor").desc}</span>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-primary">DISC</p>
                            {(["d","i","s","c"] as DISCKey[]).map((k) => {
                              const v = (perfilComport as any)[`peso_${k}`] ?? 3;
                              return (
                                <div key={k} className="flex items-center gap-2">
                                  <span className="text-xs w-24 text-muted-foreground">{DISC_LABELS[k]}</span>
                                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${(v/5)*100}%` }} />
                                  </div>
                                  <span className="text-xs font-medium w-4 text-right">{v}</span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-secondary">Big Five</p>
                            {(Object.keys(BIG5_LABELS) as Big5Key[]).map((k) => {
                              const v = (perfilComport as any)[k] ?? 3;
                              return (
                                <div key={k} className="flex items-center gap-2">
                                  <span className="text-xs w-24 text-muted-foreground">{BIG5_LABELS[k]}</span>
                                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                                    <div className="h-full rounded-full bg-secondary" style={{ width: `${(v/5)*100}%` }} />
                                  </div>
                                  <span className="text-xs font-medium w-4 text-right">{v}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Sem perfil comportamental salvo. Clique em Editar para criar.
                      </p>
                    )}
                  </>
                )}

                {editandoComport && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-end">
                      <Button type="button" size="sm" variant="outline" onClick={sugerirComportIA} disabled={sugerindoIA}
                        className="border-secondary/40 text-secondary hover:bg-secondary/10">
                        {sugerindoIA ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                        Sugerir com IA
                      </Button>
                    </div>

                    <div>
                      <p className="text-xs font-semibold mb-2">Arquétipo</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {ARQUETIPOS.map((a) => (
                          <button key={a.key} type="button" onClick={() => trocarDraftArquetipo(a.key)}
                            className={`rounded-lg border-2 p-2 text-left transition-all ${
                              draftArquetipo === a.key ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                            }`}>
                            <span className="text-lg">{a.icon}</span>
                            <p className="font-semibold text-xs mt-0.5">{a.label}</p>
                            <p className="text-[10px] text-muted-foreground line-clamp-2">{a.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold flex items-center gap-1"><Sliders className="h-3 w-3" /> Ajuste fino (1-5)</p>
                        <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-[11px]"
                          onClick={() => setDraftPesos(pesosDoArquetipo(draftArquetipo))}>
                          <RotateCcw className="h-3 w-3 mr-1" /> Preset
                        </Button>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-primary mb-1">DISC</p>
                        {(["d","i","s","c"] as DISCKey[]).map((k) => {
                          const campo = `peso_${k}` as keyof PesosComportamentais;
                          return (
                            <div key={k} className="grid grid-cols-[110px_1fr_28px] items-center gap-2 mb-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="text-xs cursor-help inline-flex items-center">
                                    {DISC_LABELS[k]} <HelpCircle className="h-3 w-3 ml-1 text-muted-foreground" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-[220px] text-xs">{DISC_TOOLTIPS[k]}</TooltipContent>
                              </Tooltip>
                              <Slider min={1} max={5} step={1} value={[draftPesos[campo]]}
                                onValueChange={([v]) => ajustarDraftPeso(campo, v)} />
                              <span className="text-xs font-semibold text-right">{draftPesos[campo]}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-secondary mb-1">Big Five</p>
                        {(Object.keys(BIG5_LABELS) as Big5Key[]).map((k) => (
                          <div key={k} className="grid grid-cols-[110px_1fr_28px] items-center gap-2 mb-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-xs cursor-help inline-flex items-center">
                                  {BIG5_LABELS[k]} <HelpCircle className="h-3 w-3 ml-1 text-muted-foreground" />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[220px] text-xs">{BIG5_TOOLTIPS[k]}</TooltipContent>
                            </Tooltip>
                            <Slider min={1} max={5} step={1} value={[draftPesos[k]]}
                              onValueChange={([v]) => ajustarDraftPeso(k, v)} />
                            <span className="text-xs font-semibold text-right">{draftPesos[k]}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setEditandoComport(false)}>Cancelar</Button>
                      <Button size="sm" onClick={() => salvarComport.mutate()} disabled={salvarComport.isPending}>
                        {salvarComport.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}Salvar
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent></Card>
            </TabsContent>

            <TabsContent value="competencias" className="space-y-3 mt-4">
              {!competencias.length && !riscos.length && !trilha.length && (
                <Card><CardContent className="py-6 text-sm text-muted-foreground text-center">
                  Sem competências/riscos inferidos. Re-gere o dossiê para preencher.
                </CardContent></Card>
              )}
              {competencias.length > 0 && (
                <Card><CardContent className="pt-4 space-y-3">
                  <div className="text-sm font-semibold">Competências exigidas</div>
                  {competencias.map((c, i) => (
                    <div key={i} className="border-l-2 border-primary/40 pl-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm">{c.nome}</strong>
                        <Badge variant="outline" className="text-[10px]">
                          Nível {c.nivel}/4 — {["Básico","Intermediário","Avançado","Especialista"][Math.max(0,Math.min(3,Number(c.nivel)-1))]}
                        </Badge>
                      </div>
                      {!!(c.indicadores || []).length && (
                        <ul className="mt-1 text-xs text-muted-foreground list-disc ml-5">
                          {(c.indicadores as string[]).map((ind, j) => <li key={j}>{ind}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </CardContent></Card>
              )}
              {riscos.length > 0 && (
                <Card><CardContent className="pt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold"><ShieldAlert className="h-4 w-4 text-orange-600" /> Riscos da posição</div>
                  <ul className="text-xs space-y-1 list-disc ml-5">
                    {riscos.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </CardContent></Card>
              )}
              {trilha.length > 0 && (
                <Card><CardContent className="pt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold"><GraduationCap className="h-4 w-4 text-teal-700" /> Trilha sugerida</div>
                  <div className="flex flex-wrap gap-1.5">
                    {trilha.map((t, i) => <Badge key={i} variant="secondary">{t}</Badge>)}
                  </div>
                </CardContent></Card>
              )}
            </TabsContent>

            <TabsContent value="vetores" className="space-y-4 mt-4">
              {vetores && (
                <>
                  <Card><CardContent className="pt-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold">Critérios eliminatórios e desejáveis</div>
                      {podeEditarVetores && !editandoVetores && (
                        <Button size="sm" variant="outline" onClick={iniciarEdicaoVetores}>Editar</Button>
                      )}
                    </div>
                    {!editandoVetores && (
                      <>
                        <div className="text-xs font-medium text-destructive mt-2">Eliminatórios</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(vetores.eliminatorios || []).map((e: string) => <Badge key={e} variant="destructive">{e}</Badge>)}
                          {!vetores.eliminatorios?.length && <span className="text-xs text-muted-foreground">Nenhum</span>}
                        </div>
                        <div className="text-xs font-medium mt-3">Desejáveis</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(vetores.desejaveis || []).map((e: string) => <Badge key={e} variant="outline">{e}</Badge>)}
                          {!vetores.desejaveis?.length && <span className="text-xs text-muted-foreground">Nenhum</span>}
                        </div>
                      </>
                    )}
                    {editandoVetores && (
                      <div className="space-y-3 mt-2">
                        <div>
                          <div className="text-xs font-medium text-destructive mb-1">Eliminatórios (sem isso o candidato recebe alerta — não é excluído)</div>
                          <div className="flex gap-1.5 flex-wrap mb-2">
                            {elimDraft.map((e) => (
                              <Badge key={e} variant="destructive" className="gap-1">{e}<X className="h-3 w-3 cursor-pointer" onClick={() => setElimDraft(elimDraft.filter(x => x !== e))} /></Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input value={novoElim} onChange={(e) => setNovoElim(e.target.value)} placeholder="Ex: NR-35, CNH B"
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (novoElim.trim()) { setElimDraft([...elimDraft, novoElim.trim()]); setNovoElim(""); } } }} />
                            <Button type="button" variant="outline" size="sm" onClick={() => { if (novoElim.trim()) { setElimDraft([...elimDraft, novoElim.trim()]); setNovoElim(""); } }}><Plus className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-medium mb-1">Desejáveis</div>
                          <div className="flex gap-1.5 flex-wrap mb-2">
                            {desejDraft.map((d) => (
                              <Badge key={d} variant="outline" className="gap-1">{d}<X className="h-3 w-3 cursor-pointer" onClick={() => setDesejDraft(desejDraft.filter(x => x !== d))} /></Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input value={novoDesej} onChange={(e) => setNovoDesej(e.target.value)} placeholder="Ex: Inglês básico"
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (novoDesej.trim()) { setDesejDraft([...desejDraft, novoDesej.trim()]); setNovoDesej(""); } } }} />
                            <Button type="button" variant="outline" size="sm" onClick={() => { if (novoDesej.trim()) { setDesejDraft([...desejDraft, novoDesej.trim()]); setNovoDesej(""); } }}><Plus className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => salvarVetores.mutate()} disabled={salvarVetores.isPending}>
                            {salvarVetores.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}Salvar
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditandoVetores(false)}>Cancelar</Button>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> Raio prioritário: {vetores.raio_prioritario_km} km
                    </p>
                  </CardContent></Card>

                  <Card><CardContent className="pt-4 space-y-3">
                    <div className="text-sm font-semibold">Pesos do ranking (soma 100%)</div>
                    <p className="text-xs text-muted-foreground">A Secretaria pode priorizar território (combate à exclusão) ou comportamento (turismo de alto contato).</p>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1"><span>Técnico</span><strong>{(pesoTec * 100).toFixed(0)}%</strong></div>
                        <Slider value={[pesoTec]} min={0} max={1} step={0.05} onValueChange={(v) => normalizar("tec", v[0])} />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1"><span>Comportamental</span><strong>{(pesoCom * 100).toFixed(0)}%</strong></div>
                        <Slider value={[pesoCom]} min={0} max={1} step={0.05} onValueChange={(v) => normalizar("com", v[0])} />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1"><span>Territorial</span><strong>{(pesoTer * 100).toFixed(0)}%</strong></div>
                        <Slider value={[pesoTer]} min={0} max={1} step={0.05} onValueChange={(v) => normalizar("ter", v[0])} />
                      </div>
                    </div>
                    <Button onClick={() => calcularMatches.mutate()} disabled={calcularMatches.isPending} className="w-full mt-2">
                      {calcularMatches.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Users className="h-4 w-4 mr-2" />}
                      Salvar pesos e recalcular ranking
                    </Button>
                  </CardContent></Card>
                </>
              )}
              {!vetores && <p className="text-sm text-muted-foreground text-center py-8">Perfile a vaga primeiro na aba Perfil IA.</p>}
            </TabsContent>

            <TabsContent value="matches" className="space-y-2 mt-4">
              {matchLoading && <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" /></div>}
              {!matchLoading && !matches?.length && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum match calculado. Vá em "Vetores & Pesos" e clique em calcular.
                </p>
              )}
              {matches?.map((m: any) => (
                <Card key={m.id}>
                  <CardContent className="pt-3 pb-3">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm">{m.candidatos?.nome_completo || m.candidato_id.slice(0, 8)}</strong>
                        <Badge variant={m.score_total >= 70 ? "default" : m.score_total >= 50 ? "secondary" : "outline"}>
                          {m.score_total}%
                        </Badge>
                      </div>
                      <div className="flex gap-1 text-[10px] text-muted-foreground">
                        <span>T:{m.score_tecnico}</span>
                        <span>C:{m.score_comportamental}</span>
                        <span>G:{m.score_territorial}</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{m.explicacao_acessivel}</p>
                    {!!m.alertas?.length && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {m.alertas.slice(0, 3).map((a: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-[10px] text-orange-700 border-orange-300">
                            <AlertTriangle className="h-2.5 w-2.5 mr-1" />{a}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}