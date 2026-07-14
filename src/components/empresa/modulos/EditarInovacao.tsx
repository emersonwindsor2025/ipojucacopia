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
import { Pencil, Lightbulb } from "lucide-react";

interface Props { empresaId: string; }

export function EditarInovacao({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-inovacao", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_inovacao").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    nivel_digitalizacao: 1, usa_ecommerce: false, investe_pd: false,
    valor_pd_faixa: "", tem_pi: false, interesse_parceria_academica: false,
  });

  useEffect(() => {
    if (data) setForm({
      nivel_digitalizacao: data.nivel_digitalizacao ?? 1,
      usa_ecommerce: data.usa_ecommerce ?? false,
      investe_pd: data.investe_pd ?? false,
      valor_pd_faixa: data.valor_pd_faixa || "",
      tem_pi: data.tem_pi ?? false,
      interesse_parceria_academica: data.interesse_parceria_academica ?? false,
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        empresa_id: empresaId,
        nivel_digitalizacao: form.nivel_digitalizacao,
        usa_ecommerce: form.usa_ecommerce,
        investe_pd: form.investe_pd,
        valor_pd_faixa: form.valor_pd_faixa || null,
        tem_pi: form.tem_pi,
        interesse_parceria_academica: form.interesse_parceria_academica,
      };
      if (data?.id) {
        const { error } = await supabase.from("empresa_inovacao").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_inovacao").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Dados de inovação atualizados!"); queryClient.invalidateQueries({ queryKey: ["empresa-inovacao"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><Lightbulb className="h-5 w-5" /> Inovação & Tecnologia</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">Nível digitalização</p><p className="text-sm">{data?.nivel_digitalizacao ?? "—"}/5</p></div>
            <div><p className="text-xs text-muted-foreground">E-commerce</p><p className="text-sm">{data?.usa_ecommerce ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Investe em P&D</p><p className="text-sm">{data?.investe_pd ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Propriedade intelectual</p><p className="text-sm">{data?.tem_pi ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Parceria acadêmica</p><p className="text-sm">{data?.interesse_parceria_academica ? "Sim" : "Não"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Lightbulb className="h-5 w-5" /> Editar Inovação</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Nível de digitalização (1-5)</Label>
            <Select value={String(form.nivel_digitalizacao)} onValueChange={v => setForm({...form, nivel_digitalizacao: +v})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {[1,2,3,4,5].map(n => <SelectItem key={n} value={String(n)}>{n} - {["Nenhum","Básico","Intermediário","Avançado","Completo"][n-1]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {form.investe_pd && <div className="space-y-2"><Label>Faixa de investimento P&D</Label><Input value={form.valor_pd_faixa} onChange={e => setForm({...form, valor_pd_faixa: e.target.value})} /></div>}
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.usa_ecommerce} onCheckedChange={v => setForm({...form, usa_ecommerce: v})} /><Label>Usa e-commerce</Label></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.investe_pd} onCheckedChange={v => setForm({...form, investe_pd: v})} /><Label>Investe em P&D</Label></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.tem_pi} onCheckedChange={v => setForm({...form, tem_pi: v})} /><Label>Propriedade intelectual</Label></div>
          <div className="flex items-center gap-2 pt-6"><Switch checked={form.interesse_parceria_academica} onCheckedChange={v => setForm({...form, interesse_parceria_academica: v})} /><Label>Interesse em parceria acadêmica</Label></div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
