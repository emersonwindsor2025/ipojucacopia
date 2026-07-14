import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Calendar } from "lucide-react";

interface Acao {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: string;
  local: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  status: string;
}

const TIPOS = [
  { v: "mutirao", l: "Mutirão" },
  { v: "feirao", l: "Feirão de Empregos" },
  { v: "atendimento_itinerante", l: "Atendimento Itinerante" },
  { v: "outro", l: "Outro" },
];
const STATUS = [
  { v: "ativo", l: "Ativo", c: "bg-primary text-primary-foreground" },
  { v: "encerrado", l: "Encerrado", c: "bg-secondary text-secondary-foreground" },
  { v: "rascunho", l: "Rascunho", c: "bg-muted text-foreground" },
];

const empty: Partial<Acao> = { nome: "", tipo: "mutirao", status: "ativo" };

export function AcoesMutiraoManager() {
  const [items, setItems] = useState<Acao[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Acao> | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("acoes_mutirao" as any).select("*").order("criado_em", { ascending: false });
    setItems((data as any) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing?.nome) { toast.error("Informe o nome"); return; }
    const payload: any = {
      nome: editing.nome,
      descricao: editing.descricao || null,
      tipo: editing.tipo || "mutirao",
      local: editing.local || null,
      data_inicio: editing.data_inicio || null,
      data_fim: editing.data_fim || null,
      status: editing.status || "ativo",
    };
    const { error } = editing.id
      ? await supabase.from("acoes_mutirao" as any).update(payload).eq("id", editing.id)
      : await supabase.from("acoes_mutirao" as any).insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success("Ação salva");
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Ações & Mutirões</h3>
        <Button onClick={() => setEditing(empty)}><Plus className="h-4 w-4 mr-2" />Nova ação</Button>
      </div>

      {loading ? <p className="text-muted-foreground text-sm">Carregando…</p> : items.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground text-sm">Nenhuma ação cadastrada.</CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => {
            const st = STATUS.find((s) => s.v === a.status);
            return (
              <Card key={a.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-base">{a.nome}</CardTitle>
                    <Badge className={st?.c}>{st?.l || a.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-muted-foreground line-clamp-2">{a.descricao || "—"}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {a.data_inicio || "?"} → {a.data_fim || "?"}
                  </div>
                  {a.local && <p className="text-xs text-muted-foreground">📍 {a.local}</p>}
                  <Button size="sm" variant="outline" onClick={() => setEditing(a)}>
                    <Pencil className="h-3 w-3 mr-1" />Editar
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar ação" : "Nova ação"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nome *</Label><Input value={editing?.nome || ""} onChange={(e) => setEditing({ ...editing!, nome: e.target.value })} /></div>
            <div><Label>Descrição</Label><Textarea rows={3} value={editing?.descricao || ""} onChange={(e) => setEditing({ ...editing!, descricao: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Tipo</Label>
                <Select value={editing?.tipo || "mutirao"} onValueChange={(v) => setEditing({ ...editing!, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TIPOS.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={editing?.status || "ativo"} onValueChange={(v) => setEditing({ ...editing!, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUS.map((s) => <SelectItem key={s.v} value={s.v}>{s.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Data início</Label><Input type="date" value={editing?.data_inicio || ""} onChange={(e) => setEditing({ ...editing!, data_inicio: e.target.value })} /></div>
              <div><Label>Data fim</Label><Input type="date" value={editing?.data_fim || ""} onChange={(e) => setEditing({ ...editing!, data_fim: e.target.value })} /></div>
            </div>
            <div><Label>Local</Label><Input value={editing?.local || ""} onChange={(e) => setEditing({ ...editing!, local: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={save}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}