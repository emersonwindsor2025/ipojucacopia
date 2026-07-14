import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, X, FileText } from "lucide-react";

interface Props { empresaId: string; }

export function EditarCNAE({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [novoCnae, setNovoCnae] = useState("");
  const [tipoNovo, setTipoNovo] = useState("primario");

  const { data: cnaes } = useQuery({
    queryKey: ["empresa-cnaes", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_cnaes").select("*").eq("empresa_id", empresaId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("empresa_cnaes").insert({
        empresa_id: empresaId,
        cnae_codigo: novoCnae.trim(),
        tipo: tipoNovo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("CNAE adicionado!");
      queryClient.invalidateQueries({ queryKey: ["empresa-cnaes"] });
      setNovoCnae("");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("empresa_cnaes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("CNAE removido!");
      queryClient.invalidateQueries({ queryKey: ["empresa-cnaes"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><FileText className="h-5 w-5" /> CNAE</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {cnaes?.map((c) => (
            <Badge key={c.id} variant={c.tipo === "primario" ? "default" : "secondary"} className="gap-1">
              {c.cnae_codigo} ({c.tipo})
              <button onClick={() => removeMutation.mutate(c.id)} className="ml-1 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {!cnaes?.length && <p className="text-sm text-muted-foreground">Nenhum CNAE cadastrado.</p>}
        </div>
        <div className="flex items-end gap-2">
          <div className="space-y-2 flex-1">
            <Label>Código CNAE</Label>
            <Input value={novoCnae} onChange={e => setNovoCnae(e.target.value)} placeholder="Ex: 4711-3/02" />
          </div>
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select value={tipoNovo} onValueChange={setTipoNovo}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="primario">Primário</SelectItem>
                <SelectItem value="secundario">Secundário</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={() => addMutation.mutate()} disabled={!novoCnae.trim() || addMutation.isPending}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
