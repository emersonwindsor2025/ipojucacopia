import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil, Users } from "lucide-react";

interface Props { empresaId: string; }

export function EditarPessoas({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-pessoas", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_pessoas").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    total_funcionarios: 0, funcionarios_ipojuca: 0, pct_mao_obra_local: 0,
    vagas_abertas: 0, emprega_pcd: false, qtd_pcd: 0,
    pct_mulheres_lideranca: 0, pct_jovens_vulneraveis: 0, faixa_salarial_predominante: "",
  });

  useEffect(() => {
    if (data) setForm({
      total_funcionarios: data.total_funcionarios ?? 0,
      funcionarios_ipojuca: data.funcionarios_ipojuca ?? 0,
      pct_mao_obra_local: data.pct_mao_obra_local ?? 0,
      vagas_abertas: data.vagas_abertas ?? 0,
      emprega_pcd: data.emprega_pcd ?? false,
      qtd_pcd: data.qtd_pcd ?? 0,
      pct_mulheres_lideranca: data.pct_mulheres_lideranca ?? 0,
      pct_jovens_vulneraveis: data.pct_jovens_vulneraveis ?? 0,
      faixa_salarial_predominante: data.faixa_salarial_predominante || "",
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = { empresa_id: empresaId, ...form };
      if (data?.id) {
        const { error } = await supabase.from("empresa_pessoas").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_pessoas").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Dados de pessoas atualizados!"); queryClient.invalidateQueries({ queryKey: ["empresa-pessoas"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><Users className="h-5 w-5" /> Pessoas & RH</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">Total funcionários</p><p className="text-sm">{data?.total_funcionarios ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Funcionários em Ipojuca</p><p className="text-sm">{data?.funcionarios_ipojuca ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">% Mão de obra local</p><p className="text-sm">{data?.pct_mao_obra_local ?? "—"}%</p></div>
            <div><p className="text-xs text-muted-foreground">Vagas abertas</p><p className="text-sm">{data?.vagas_abertas ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Emprega PCD</p><p className="text-sm">{data?.emprega_pcd ? `Sim (${data.qtd_pcd})` : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">% Mulheres liderança</p><p className="text-sm">{data?.pct_mulheres_lideranca ?? "—"}%</p></div>
            <div><p className="text-xs text-muted-foreground">Faixa salarial</p><p className="text-sm">{data?.faixa_salarial_predominante || "—"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Users className="h-5 w-5" /> Editar Pessoas & RH</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2"><Label>Total funcionários</Label><Input type="number" value={form.total_funcionarios} onChange={e => setForm({...form, total_funcionarios: +e.target.value})} /></div>
          <div className="space-y-2"><Label>Funcionários Ipojuca</Label><Input type="number" value={form.funcionarios_ipojuca} onChange={e => setForm({...form, funcionarios_ipojuca: +e.target.value})} /></div>
          <div className="space-y-2"><Label>% Mão de obra local</Label><Input type="number" value={form.pct_mao_obra_local} onChange={e => setForm({...form, pct_mao_obra_local: +e.target.value})} /></div>
          <div className="space-y-2"><Label>Vagas abertas</Label><Input type="number" value={form.vagas_abertas} onChange={e => setForm({...form, vagas_abertas: +e.target.value})} /></div>
          <div className="space-y-2"><Label>Qtd PCD</Label><Input type="number" value={form.qtd_pcd} onChange={e => setForm({...form, qtd_pcd: +e.target.value})} /></div>
          <div className="space-y-2"><Label>% Mulheres liderança</Label><Input type="number" value={form.pct_mulheres_lideranca} onChange={e => setForm({...form, pct_mulheres_lideranca: +e.target.value})} /></div>
          <div className="space-y-2 flex items-center gap-2 pt-6"><Switch checked={form.emprega_pcd} onCheckedChange={v => setForm({...form, emprega_pcd: v})} /><Label>Emprega PCD</Label></div>
          <div className="space-y-2">
            <Label>Faixa salarial predominante</Label>
            <Select value={form.faixa_salarial_predominante} onValueChange={v => setForm({...form, faixa_salarial_predominante: v})}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="até 1 SM">Até 1 SM</SelectItem>
                <SelectItem value="1-2 SM">1–2 SM</SelectItem>
                <SelectItem value="2-3 SM">2–3 SM</SelectItem>
                <SelectItem value="3-5 SM">3–5 SM</SelectItem>
                <SelectItem value="5+ SM">5+ SM</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
