import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ChevronRight, Loader2, RefreshCw, Bell, Calendar, Award, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const TIPO_META: Record<string, { label: string; icon: any; color: string }> = {
  matinal: { label: "Bom dia", icon: Sparkles, color: "text-secondary" },
  alerta_inatividade: { label: "Vamos retomar", icon: AlertTriangle, color: "text-amber-600" },
  alerta_marco: { label: "Marco alcançado", icon: Award, color: "text-accent" },
  alerta_vaga: { label: "Oportunidade", icon: Bell, color: "text-primary" },
  conquista: { label: "Conquista", icon: Award, color: "text-accent" },
};

export function CoachCard({ candidatoId }: { candidatoId?: string }) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [gerando, setGerando] = useState(false);

  const { data: mensagens, isLoading } = useQuery({
    queryKey: ["coach-mensagens", candidatoId],
    queryFn: async () =>
      (await supabase.from("coach_mensagens").select("*").eq("candidato_id", candidatoId!).order("criada_em", { ascending: false }).limit(30)).data ?? [],
    enabled: !!candidatoId,
    refetchInterval: 60_000,
  });

  const ultima = mensagens?.[0];
  const naoLidas = mensagens?.filter((m: any) => !m.lida).length ?? 0;

  const marcarLida = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("coach_mensagens").update({ lida: true }).eq("id", id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach-mensagens"] }),
  });

  const gerarAgora = async () => {
    if (!candidatoId) return;
    setGerando(true);
    try {
      const { error } = await supabase.functions.invoke("coach-ia-diario", {
        body: { candidato_id: candidatoId },
      });
      if (error) throw error;
      toast.success("Coach IA atualizou sua mensagem!");
      qc.invalidateQueries({ queryKey: ["coach-mensagens"] });
    } catch (e: any) {
      toast.error(e.message ?? "Falha ao gerar mensagem");
    } finally {
      setGerando(false);
    }
  };

  if (isLoading || !candidatoId) return null;

  if (!ultima) {
    return (
      <Card className="border-secondary/30 bg-gradient-to-br from-secondary/5 to-primary/5">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/15">
            <Sparkles className="h-5 w-5 text-secondary" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm">Seu Coach IA está pronto</p>
            <p className="text-xs text-muted-foreground">Toque para receber sua primeira mensagem de coaching personalizada.</p>
          </div>
          <Button size="sm" onClick={gerarAgora} disabled={gerando}>
            {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Começar"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const meta = TIPO_META[ultima.tipo] ?? TIPO_META.matinal;
  const Icon = meta.icon;

  return (
    <>
      <Card className="border-secondary/30 bg-gradient-to-br from-secondary/5 via-card to-primary/5 overflow-hidden">
        <CardContent className="p-0">
          <button onClick={() => { setAberto(true); if (!ultima.lida) marcarLida.mutate(ultima.id); }} className="w-full text-left">
            <div className="flex items-start gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/15">
                <Icon className={`h-5 w-5 ${meta.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm">{ultima.titulo}</p>
                  <Badge variant="outline" className="text-[10px] h-4">Coach IA</Badge>
                  {!ultima.lida && <span className="h-2 w-2 rounded-full bg-secondary" />}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{ultima.mensagem}</p>
                <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(ultima.criada_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
            </div>
          </button>
          <div className="flex items-center justify-between border-t bg-muted/30 px-3 py-1.5">
            <span className="text-[10px] text-muted-foreground">
              {naoLidas > 0 ? `${naoLidas} nova(s)` : "Tudo em dia"} · {mensagens?.length} no histórico
            </span>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={gerarAgora} disabled={gerando}>
              {gerando ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
              Nova mensagem
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-secondary" /> Coach IA — Seu desenvolvimento
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-3">
            <div className="space-y-3">
              {mensagens?.map((m: any) => {
                const mt = TIPO_META[m.tipo] ?? TIPO_META.matinal;
                const MIcon = mt.icon;
                return (
                  <div key={m.id} className="border rounded-lg p-3 bg-card">
                    <div className="flex items-center gap-2 mb-1">
                      <MIcon className={`h-4 w-4 ${mt.color}`} />
                      <p className="font-semibold text-sm flex-1">{m.titulo}</p>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(m.criada_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap text-foreground/90">{m.mensagem}</p>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}