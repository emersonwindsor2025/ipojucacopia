import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Pencil, TrendingUp } from "lucide-react";

interface Props { empresaId: string; }

export function EditarEconomico({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-economico", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_economico").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    faturamento_faixa: "", exporta: false, pct_fornecedores_locais: 0,
    tem_acesso_credito: false, dificuldade_credito: "",
    investimento_previsto: false, investimento_valor_faixa: "", investimento_tipo: "",
  });

  useEffect(() => {
    if (data) setForm({
      faturamento_faixa: data.faturamento_faixa || "",
      exporta: data.exporta ?? false,
      pct_fornecedores_locais: data.pct_fornecedores_locais ?? 0,
      tem_acesso_credito: data.tem_acesso_credito ?? false,
      dificuldade_credito: data.dificuldade_credito || "",
      investimento_previsto: data.investimento_previsto ?? false,
      investimento_valor_faixa: data.investimento_valor_faixa || "",
      investimento_tipo: data.investimento_tipo || "",
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        empresa_id: empresaId,
        faturamento_faixa: form.faturamento_faixa || null,
        exporta: form.exporta,
        pct_fornecedores_locais: form.pct_fornecedores_locais,
        tem_acesso_credito: form.tem_acesso_credito,
        dificuldade_credito: form.dificuldade_credito || null,
        investimento_previsto: form.investimento_previsto,
        investimento_valor_faixa: form.investimento_valor_faixa || null,
        investimento_tipo: form.investimento_tipo || null,
      };
      if (data?.id) {
        const { error } = await supabase.from("empresa_economico").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_economico").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Dados econômicos atualizados!"); queryClient.invalidateQueries({ queryKey: ["empresa-economico"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><TrendingUp className="h-5 w-5" /> Econômico & Mercado</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">Faturamento</p><p className="text-sm">{data?.faturamento_faixa || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Exporta</p><p className="text-sm">{data?.exporta ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">% Fornecedores locais</p><p className="text-sm">{data?.pct_fornecedores_locais ?? "—"}%</p></div>
            <div><p className="text-xs text-muted-foreground">Acesso a crédito</p><p className="text-sm">{data?.tem_acesso_credito ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Investimento previsto</p><p className="text-sm">{data?.investimento_previsto ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Tipo investimento</p><p className="text-sm">{data?.investimento_tipo || "—"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><TrendingUp className="h-5 w-5" /> Editar Econômico</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Faixa de faturamento</Label>
            <Select value={form.faturamento_faixa} onValueChange={v => setForm({...form, faturamento_faixa: v})}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="até 81k">Até R$ 81 mil</SelectItem>
                <SelectItem value="81k-360k">R$ 81 mil – R$ 360 mil</SelectItem>
                <SelectItem value="360k-4.8M">R$ 360 mil – R$ 4,8 milhões</SelectItem>
                <SelectItem value="4.8M-300M">R$ 4,8M – R$ 300M</SelectItem>
                <SelectItem value="acima 300M">Acima de R$ 300M</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>% Fornecedores locais</Label><Input type="number" value={form.pct_fornecedores_locais} onChange={e => setForm({...form, pct_fornecedores_locais: +e.target.value})} /></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.exporta} onCheckedChange={v => setForm({...form, exporta: v})} /><Label>Exporta</Label></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.tem_acesso_credito} onCheckedChange={v => setForm({...form, tem_acesso_credito: v})} /><Label>Tem acesso a crédito</Label></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.investimento_previsto} onCheckedChange={v => setForm({...form, investimento_previsto: v})} /><Label>Investimento previsto</Label></div>
          {form.investimento_previsto && (
            <>
              <div className="space-y-2"><Label>Valor do investimento</Label><Input value={form.investimento_valor_faixa} onChange={e => setForm({...form, investimento_valor_faixa: e.target.value})} /></div>
              <div className="space-y-2"><Label>Tipo do investimento</Label><Input value={form.investimento_tipo} onChange={e => setForm({...form, investimento_tipo: e.target.value})} /></div>
            </>
          )}
          {!form.tem_acesso_credito && (
            <div className="space-y-2 sm:col-span-2"><Label>Dificuldade de crédito</Label><Textarea value={form.dificuldade_credito} onChange={e => setForm({...form, dificuldade_credito: e.target.value})} rows={2} /></div>
          )}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
