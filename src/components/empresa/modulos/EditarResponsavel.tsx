import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Pencil, UserCircle } from "lucide-react";

interface Props { empresaId: string; }

export function EditarResponsavel({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-responsavel", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa_responsavel").select("*").eq("empresa_id", empresaId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({ nome: "", cpf: "", email: "", telefone: "", cargo: "" });

  useEffect(() => {
    if (data) setForm({ nome: data.nome || "", cpf: data.cpf || "", email: data.email || "", telefone: data.telefone || "", cargo: data.cargo || "" });
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = { empresa_id: empresaId, nome: form.nome, cpf: form.cpf || null, email: form.email || null, telefone: form.telefone || null, cargo: form.cargo || null };
      if (data?.id) {
        const { error } = await supabase.from("empresa_responsavel").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_responsavel").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Responsável atualizado!"); queryClient.invalidateQueries({ queryKey: ["empresa-responsavel"] }); setEditing(false); },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><UserCircle className="h-5 w-5" /> Responsável</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Nome</p><p className="text-sm">{data?.nome || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Cargo</p><p className="text-sm">{data?.cargo || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Email</p><p className="text-sm">{data?.email || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Telefone</p><p className="text-sm">{data?.telefone || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">CPF</p><p className="text-sm">{data?.cpf || "—"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><UserCircle className="h-5 w-5" /> Editar Responsável</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={e => setForm({...form, nome: e.target.value})} /></div>
          <div className="space-y-2"><Label>Cargo</Label><Input value={form.cargo} onChange={e => setForm({...form, cargo: e.target.value})} /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} type="email" /></div>
          <div className="space-y-2"><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm({...form, telefone: e.target.value})} /></div>
          <div className="space-y-2"><Label>CPF</Label><Input value={form.cpf} onChange={e => setForm({...form, cpf: e.target.value})} /></div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={!form.nome || mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
