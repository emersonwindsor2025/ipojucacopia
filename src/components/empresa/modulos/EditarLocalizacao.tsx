import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Pencil, MapPin } from "lucide-react";

interface Props { empresaId: string; }

export function EditarLocalizacao({ empresaId }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data } = useQuery({
    queryKey: ["empresa-localizacao", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresa_localizacao")
        .select("*")
        .eq("empresa_id", empresaId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    endereco: "", bairro: "", distrito: "", cep: "",
    latitude: "", longitude: "",
  });

  useEffect(() => {
    if (data) {
      setForm({
        endereco: data.endereco || "",
        bairro: data.bairro || "",
        distrito: data.distrito || "",
        cep: data.cep || "",
        latitude: data.latitude?.toString() || "",
        longitude: data.longitude?.toString() || "",
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        empresa_id: empresaId,
        endereco: form.endereco || null,
        bairro: form.bairro || null,
        distrito: form.distrito || null,
        cep: form.cep || null,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
      };
      if (data?.id) {
        const { error } = await supabase.from("empresa_localizacao").update(payload).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_localizacao").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Localização atualizada!");
      queryClient.invalidateQueries({ queryKey: ["empresa-localizacao"] });
      setEditing(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg"><MapPin className="h-5 w-5" /> Localização</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Endereço</p><p className="text-sm">{data?.endereco || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Bairro</p><p className="text-sm">{data?.bairro || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Distrito</p><p className="text-sm">{data?.distrito || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">CEP</p><p className="text-sm">{data?.cep || "—"}</p></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><MapPin className="h-5 w-5" /> Editar Localização</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Endereço</Label><Input value={form.endereco} onChange={e => setForm({...form, endereco: e.target.value})} /></div>
          <div className="space-y-2"><Label>Bairro</Label><Input value={form.bairro} onChange={e => setForm({...form, bairro: e.target.value})} /></div>
          <div className="space-y-2"><Label>Distrito</Label><Input value={form.distrito} onChange={e => setForm({...form, distrito: e.target.value})} /></div>
          <div className="space-y-2"><Label>CEP</Label><Input value={form.cep} onChange={e => setForm({...form, cep: e.target.value})} placeholder="00000-000" /></div>
          <div className="space-y-2"><Label>Latitude</Label><Input value={form.latitude} onChange={e => setForm({...form, latitude: e.target.value})} type="number" step="any" /></div>
          <div className="space-y-2"><Label>Longitude</Label><Input value={form.longitude} onChange={e => setForm({...form, longitude: e.target.value})} type="number" step="any" /></div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Salvando..." : "Salvar"}</Button>
          <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}
