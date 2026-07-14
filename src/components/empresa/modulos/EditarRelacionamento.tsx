import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil, Handshake } from "lucide-react";

interface Props { empresaId: string; }

export function EditarRelacionamento({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-relacionamento", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_relacionamento").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    nps_score: 0, nps_comentario: "", canal_preferido: "whatsapp",
    interesse_apl: false, setor_apl: "",
    participou_programas_anteriores: false,
  });

  useEffect(() => {
    if (data) setForm({
      nps_score: data.nps_score ?? 0,
      nps_comentario: data.nps_comentario || "",
      canal_preferido: data.canal_preferido || "whatsapp",
      interesse_apl: data.interesse_apl ?? false,
      setor_apl: data.setor_apl || "",
      participou_programas_anteriores: data.participou_programas_anteriores ?? false,
    });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        empresa_id: empresaId,
        nps_score: form.nps_score,
        nps_comentario: form.nps_comentario || null,
        canal_preferido: form.canal_preferido,
        interesse_apl: form.interesse_apl,
        setor_apl: form.setor_apl || null,
        participou_programas_anteriores: form.participou_programas_anteriores,
      };
      if (data?.id) {
        const { error } = await supabase.from("empresa_relacionamento").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_relacionamento").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Relacionamento atualizado!"); queryClient.invalidateQueries({ queryKey: ["empresa-relacionamento"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><Handshake className="h-5 w-5" /> Relacionamento</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">NPS</p><p className="text-sm">{data?.nps_score ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Canal preferido</p><p className="text-sm">{data?.canal_preferido || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Interesse em APL</p><p className="text-sm">{data?.interesse_apl ? `Sim (${data.setor_apl || "—"})` : "Não"}</p></div>
            <div><p className="text-xs text-muted-foreground">Programas anteriores</p><p className="text-sm">{data?.participou_programas_anteriores ? "Sim" : "Não"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Handshake className="h-5 w-5" /> Editar Relacionamento</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>NPS (0-10)</Label><Input type="number" min={0} max={10} value={form.nps_score} onChange={e => setForm({...form, nps_score: +e.target.value})} /></div>
          <div className="space-y-2">
            <Label>Canal preferido</Label>
            <Select value={form.canal_preferido} onValueChange={v => setForm({...form, canal_preferido: v})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="telefone">Telefone</SelectItem>
                <SelectItem value="presencial">Presencial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2"><Label>Comentário NPS</Label><Textarea value={form.nps_comentario} onChange={e => setForm({...form, nps_comentario: e.target.value})} rows={2} /></div>
          <div className="flex items-center gap-2"><Switch checked={form.interesse_apl} onCheckedChange={v => setForm({...form, interesse_apl: v})} /><Label>Interesse em APL</Label></div>
          {form.interesse_apl && <div className="space-y-2"><Label>Setor APL</Label><Input value={form.setor_apl} onChange={e => setForm({...form, setor_apl: e.target.value})} /></div>}
          <div className="flex items-center gap-2"><Switch checked={form.participou_programas_anteriores} onCheckedChange={v => setForm({...form, participou_programas_anteriores: v})} /><Label>Participou de programas anteriores</Label></div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
