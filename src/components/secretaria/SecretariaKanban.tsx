import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CandidatoDrawer } from "@/components/secretaria/CandidatoDrawer";
import { GripVertical, User, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

const COLUMNS = [
  { key: "inscrito", label: "Inscritos", color: "bg-muted" },
  { key: "analise", label: "Em Análise", color: "bg-secondary/10" },
  { key: "entrevista", label: "Entrevista", color: "bg-primary/10" },
  { key: "encaminhado", label: "Encaminhado", color: "bg-accent/10" },
  { key: "contratado", label: "Contratado", color: "bg-accent/20" },
  { key: "descontinuado", label: "Descontinuado", color: "bg-destructive/10" },
];

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70
      ? "bg-accent text-accent-foreground"
      : score >= 50
      ? "bg-secondary text-secondary-foreground"
      : "bg-destructive text-destructive-foreground";
  return <Badge className={`text-xs ${color}`}>{score}</Badge>;
}

export function SecretariaKanban() {
  const queryClient = useQueryClient();
  const [selectedCandidatura, setSelectedCandidatura] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [calculatingIds, setCalculatingIds] = useState<Set<string>>(new Set());

  const { data: candidaturas, isLoading } = useQuery({
    queryKey: ["sec-kanban-candidaturas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidaturas")
        .select("*, candidatos(id, nome_completo, area_atuacao_desejada, score_geral, email, telefone, escolaridade, situacao_atual, como_chamar, sexo, data_nascimento, endereco, cursos_tecnicos, idioma, cnh, is_pcd, tem_mei, quer_empreender, interesse_curso, canal_preferido, skills, horario_preferido, avatar_url), vagas(id, titulo, empresas(nome))")
        .order("criado_em", { ascending: false });
      if (error) throw error;

      // Fetch behavioral profiles for all candidates
      const candidatoIds = [...new Set((data ?? []).map((c: any) => (c.candidatos as any)?.id).filter(Boolean))];
      const { data: perfis } = candidatoIds.length > 0
        ? await supabase.from("perfis_comportamentais").select("candidato_id, perfil_primario").in("candidato_id", candidatoIds)
        : { data: [] };

      const perfilMap = new Map((perfis ?? []).map((p: any) => [p.candidato_id, p.perfil_primario]));
      return (data ?? []).map((c: any) => ({
        ...c,
        perfil_disc: perfilMap.get((c.candidatos as any)?.id) ?? null,
      }));
    },
  });

  const updateEtapa = useMutation({
    mutationFn: async ({ id, etapa }: { id: string; etapa: string }) => {
      const { error } = await supabase
        .from("candidaturas")
        .update({ etapa, ...(etapa === "encaminhado" ? { encaminhado_em: new Date().toISOString() } : {}) })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] });
      toast.success("Etapa atualizada!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const calcularScore = async (candidatura: any) => {
    const candidato = candidatura.candidatos as any;
    const vaga = candidatura.vagas as any;
    if (!candidato?.id || !vaga?.id) {
      toast.error("Candidato ou vaga não encontrados");
      return;
    }

    setCalculatingIds((prev) => new Set(prev).add(candidatura.id));
    try {
      const { data, error } = await supabase.functions.invoke("calcular-score-candidato", {
        body: {
          candidato_id: candidato.id,
          vaga_id: vaga.id,
          candidatura_id: candidatura.id,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(`Score calculado: ${data.score_geral}/100`);
      queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao calcular score");
    } finally {
      setCalculatingIds((prev) => {
        const next = new Set(prev);
        next.delete(candidatura.id);
        return next;
      });
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = useCallback((e: React.DragEvent, targetEtapa: string) => {
    e.preventDefault();
    if (draggedId) {
      updateEtapa.mutate({ id: draggedId, etapa: targetEtapa });
      setDraggedId(null);
    }
  }, [draggedId, updateEtapa]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const openDrawer = (cand: any) => {
    setSelectedCandidatura(cand);
    setDrawerOpen(true);
  };

  const getColumnCards = (etapa: string) =>
    candidaturas?.filter((c) => (c.etapa ?? "inscrito") === etapa) ?? [];

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <div key={col.key} className="min-w-[280px] flex-1 animate-pulse">
              <div className="h-8 w-32 rounded bg-muted mb-3" />
              <div className="space-y-2">
                <div className="h-24 rounded bg-muted" />
                <div className="h-24 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map((col) => {
          const cards = getColumnCards(col.key);
          return (
            <div
              key={col.key}
              className="min-w-[280px] flex-1"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.key)}
            >
              <div className="mb-3 flex items-center gap-2">
                <h3 className="font-semibold text-sm">{col.label}</h3>
                <Badge variant="secondary" className="text-xs">{cards.length}</Badge>
              </div>
              <ScrollArea className={`rounded-lg ${col.color} p-2 min-h-[200px] max-h-[calc(100vh-220px)]`}>
                <div className="space-y-2">
                  {cards.map((card) => {
                    const candidato = card.candidatos as any;
                    const isCalc = calculatingIds.has(card.id);
                    return (
                      <Card
                        key={card.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, card.id)}
                        className="cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
                      >
                        <CardContent className="p-3">
                          <div className="flex items-start gap-2" onClick={() => openDrawer(card)}>
                            <GripVertical className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-medium text-sm truncate flex-1">
                                  {candidato?.nome_completo}
                                </p>
                                {/* DISC badge */}
                                {(() => {
                                  const perfComport = (card as any).perfil_disc;
                                  if (!perfComport) return null;
                                  const colors: Record<string, string> = {
                                    executor: "bg-red-500/15 text-red-700 border-red-300",
                                    comunicador: "bg-orange-500/15 text-orange-700 border-orange-300",
                                    planejador: "bg-green-500/15 text-green-700 border-green-300",
                                    analista: "bg-blue-500/15 text-blue-700 border-blue-300",
                                  };
                                  return (
                                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${colors[perfComport] ?? ""}`}>
                                      {perfComport.charAt(0).toUpperCase() + perfComport.slice(1, 4)}
                                    </Badge>
                                  );
                                })()}
                              </div>
                              {candidato?.area_atuacao_desejada && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {candidato.area_atuacao_desejada}
                                </p>
                              )}
                              <div className="mt-2 flex items-center justify-between">
                                {card.score_ia != null ? (
                                  <ScoreBadge score={card.score_ia} />
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs"
                                    disabled={isCalc}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      calcularScore(card);
                                    }}
                                  >
                                    {isCalc ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <>
                                        <Sparkles className="h-3 w-3 mr-1" /> Score IA
                                      </>
                                    )}
                                  </Button>
                                )}
                                <span className="text-[10px] text-muted-foreground">
                                  {new Date(card.criado_em ?? "").toLocaleDateString("pt-BR")}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {cards.length === 0 && (
                    <div className="flex flex-col items-center py-8 text-center">
                      <User className="h-8 w-8 text-muted-foreground/30 mb-2" />
                      <p className="text-xs text-muted-foreground">Nenhum candidato</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          );
        })}
      </div>

      <CandidatoDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        candidatura={selectedCandidatura}
        onScoreCalculated={() => queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] })}
      />
    </div>
  );
}
