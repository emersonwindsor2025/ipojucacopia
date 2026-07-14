import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Pencil, Leaf } from "lucide-react";

interface Props { empresaId: string; }

export function EditarESG({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-esg", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_esg").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    tem_licenca_ambiental: false, tipo_licenca: "", gera_residuos: false,
    descarte_adequado: false, usa_energia_renovavel: false,
    realiza_acoes_sociais: false, descricao_acoes_sociais: "",
    emprega_comunidades_vulneraveis: false, volume_residuos_mensal: "",
  });

  useEffect(() => {
    if (data) setForm({
      tem_licenca_ambiental: data.tem_licenca_ambiental ?? false,
      tipo_licenca: data.tipo_licenca || "",
      gera_residuos: data.gera_residuos ?? false,
      descarte_adequado: data.descarte_adequado ?? false,
      usa_energia_renovavel: data.usa_energia_renovavel ?? false,
      realiza_acoes_sociais: data.realiza_acoes_sociais ?? false,
      descricao_acoes_sociais: data.descricao_acoes_sociais || "",
      emprega_comunidades_vulneraveis: data.emprega_comunidades_vulneraveis ?? false,
      volume_residuos_mensal: data.volume_residuos_mensal || "",
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        empresa_id: empresaId,
        tem_licenca_ambiental: form.tem_licenca_ambiental,
        tipo_licenca: form.tipo_licenca || null,
        gera_residuos: form.gera_residuos,
        descarte_adequado: form.descarte_adequado,
        usa_energia_renovavel: form.usa_energia_renovavel,
        realiza_acoes_sociais: form.realiza_acoes_sociais,
        descricao_acoes_sociais: form.descricao_acoes_sociais || null,
        emprega_comunidades_vulneraveis: form.emprega_comunidades_vulneraveis,
        volume_residuos_mensal: form.volume_residuos_mensal || null,
      };
      if (data?.id) {
        const { error } = await supabase.from("empresa_esg").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_esg").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Dados ESG atualizados!"); queryClient.invalidateQueries({ queryKey: ["empresa-esg"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><Leaf className="h-5 w-5" /> ESG & Sustentabilidade</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">Licença ambiental</p><p className="text-sm">{data?.tem_licenca_ambiental ? `Sim (${data.tipo_licenca || "—"})` : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Gera resíduos</p><p className="text-sm">{data?.gera_residuos ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Descarte adequado</p><p className="text-sm">{data?.descarte_adequado ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Energia renovável</p><p className="text-sm">{data?.usa_energia_renovavel ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Ações sociais</p><p className="text-sm">{data?.realiza_acoes_sociais ? "Sim" : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Comunidades vulneráveis</p><p className="text-sm">{data?.emprega_comunidades_vulneraveis ? "Sim" : "Não"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Leaf className="h-5 w-5" /> Editar ESG</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-2"><Switch checked={form.tem_licenca_ambiental} onCheckedChange={v => setForm({...form, tem_licenca_ambiental: v})} /><Label>Licença ambiental</Label></div>
          {form.tem_licenca_ambiental && <div className="space-y-2"><Label>Tipo de licença</Label><Input value={form.tipo_licenca} onChange={e => setForm({...form, tipo_licenca: e.target.value})} /></div>}
          <div className="flex items-center gap-2"><Switch checked={form.gera_residuos} onCheckedChange={v => setForm({...form, gera_residuos: v})} /><Label>Gera resíduos</Label></div>
          {form.gera_residuos && (
            <>
              <div className="flex items-center gap-2"><Switch checked={form.descarte_adequado} onCheckedChange={v => setForm({...form, descarte_adequado: v})} /><Label>Descarte adequado</Label></div>
              <div className="space-y-2"><Label>Volume mensal</Label><Input value={form.volume_residuos_mensal} onChange={e => setForm({...form, volume_residuos_mensal: e.target.value})} /></div>
            </>
          )}
          <div className="flex items-center gap-2"><Switch checked={form.usa_energia_renovavel} onCheckedChange={v => setForm({...form, usa_energia_renovavel: v})} /><Label>Energia renovável</Label></div>
          <div className="flex items-center gap-2"><Switch checked={form.emprega_comunidades_vulneraveis} onCheckedChange={v => setForm({...form, emprega_comunidades_vulneraveis: v})} /><Label>Emprega comunidades vulneráveis</Label></div>
          <div className="flex items-center gap-2"><Switch checked={form.realiza_acoes_sociais} onCheckedChange={v => setForm({...form, realiza_acoes_sociais: v})} /><Label>Realiza ações sociais</Label></div>
          {form.realiza_acoes_sociais && (
            <div className="space-y-2 sm:col-span-2"><Label>Descrição das ações</Label><Textarea value={form.descricao_acoes_sociais} onChange={e => setForm({...form, descricao_acoes_sociais: e.target.value})} rows={2} /></div>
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
