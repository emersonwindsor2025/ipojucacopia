import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Briefcase, Search, Send, Building2, MapPin } from "lucide-react";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  candidato: any | null;
}

export function IndicarVagaDialog({ open, onClose, candidato }: Props) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [vagaSel, setVagaSel] = useState<any | null>(null);
  const [parecer, setParecer] = useState("");
  const [salvando, setSalvando] = useState(false);

  const { data: vagas = [], isLoading } = useQuery({
    queryKey: ["indicar-vagas-abertas"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_vagas_publicas" as any)
        .select("*, empresas(nome)")
        .eq("status", "aberta")
        .order("criado_em", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: jaIndicadas = [] } = useQuery({
    queryKey: ["candidaturas-existentes", candidato?.id],
    enabled: open && !!candidato?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("candidaturas")
        .select("vaga_id")
        .eq("candidato_id", candidato.id);
      return (data ?? []).map((c) => c.vaga_id);
    },
  });

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return vagas;
    return vagas.filter((v) =>
      [v.titulo, v.area, v.empresas?.nome, v.cbo_codigo, v.cbo_titulo]
        .filter(Boolean)
        .some((s: string) => String(s).toLowerCase().includes(q))
    );
  }, [vagas, busca]);

  async function indicar() {
    if (!candidato?.id || !vagaSel) return;
    if (jaIndicadas.includes(vagaSel.id)) {
      toast.error("Este candidato já foi indicado para esta vaga.");
      return;
    }
    setSalvando(true);
    const { error } = await supabase.from("candidaturas").insert({
      candidato_id: candidato.id,
      vaga_id: vagaSel.id,
      etapa: "encaminhado",
      encaminhado_em: new Date().toISOString(),
      parecer_secretaria: parecer || null,
    });
    setSalvando(false);
    if (error) {
      toast.error("Erro ao indicar: " + error.message);
      return;
    }
    toast.success(`${candidato.nome_completo} indicado(a) para "${vagaSel.titulo}"`);
    qc.invalidateQueries({ queryKey: ["cand-perfil-candidaturas", candidato.id] });
    qc.invalidateQueries({ queryKey: ["candidaturas-existentes", candidato.id] });
    setVagaSel(null);
    setParecer("");
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl w-[92vw] max-h-[88vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-secondary" />
            Indicar candidato para vaga
          </DialogTitle>
          <DialogDescription>
            {candidato?.nome_completo} — escolha uma vaga aberta e registre o parecer da secretaria.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título, empresa, área ou CBO..."
              className="pl-9"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <ScrollArea className="flex-1 border rounded-md max-h-[40vh]">
            <div className="p-2 space-y-1.5">
              {isLoading && <p className="text-sm text-muted-foreground p-3">Carregando vagas...</p>}
              {!isLoading && filtradas.length === 0 && (
                <p className="text-sm text-muted-foreground p-3 text-center">Nenhuma vaga encontrada.</p>
              )}
              {filtradas.map((v) => {
                const ja = jaIndicadas.includes(v.id);
                const sel = vagaSel?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={ja}
                    onClick={() => setVagaSel(v)}
                    className={`w-full text-left rounded-md border p-3 transition-colors ${
                      sel ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                    } ${ja ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{v.titulo}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {v.empresas?.nome ?? "—"}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {v.area && <Badge variant="outline" className="text-[10px]"><Briefcase className="h-2.5 w-2.5 mr-0.5" />{v.area}</Badge>}
                          {v.modalidade && <Badge variant="outline" className="text-[10px]"><MapPin className="h-2.5 w-2.5 mr-0.5" />{v.modalidade}</Badge>}
                          {v.cbo_codigo && <Badge variant="outline" className="text-[10px] font-mono">CBO {v.cbo_codigo}</Badge>}
                        </div>
                      </div>
                      {ja && <Badge className="text-[10px] shrink-0" variant="secondary">Já indicado</Badge>}
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>

          <div>
            <Label htmlFor="parecer" className="text-xs">Parecer da secretaria (opcional)</Label>
            <Textarea
              id="parecer"
              placeholder="Justifique a indicação: aderência ao perfil, experiência, disponibilidade..."
              value={parecer}
              onChange={(e) => setParecer(e.target.value)}
              rows={3}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button onClick={indicar} disabled={!vagaSel || salvando} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
            <Send className="h-4 w-4 mr-1.5" />
            {salvando ? "Indicando..." : "Indicar para vaga"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}