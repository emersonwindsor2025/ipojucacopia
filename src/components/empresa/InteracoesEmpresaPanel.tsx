import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Phone, Mail, MessageSquare, Users, Calendar, ClipboardList, Search } from "lucide-react";

interface Props {
  empresaId: string;
  canEdit?: boolean;
}

const TIPOS = [
  { v: "reuniao", l: "Reunião", icon: Users },
  { v: "visita", l: "Visita", icon: ClipboardList },
  { v: "ligacao", l: "Ligação", icon: Phone },
  { v: "email", l: "E-mail", icon: Mail },
  { v: "whatsapp", l: "WhatsApp", icon: MessageSquare },
  { v: "solicitacao", l: "Solicitação", icon: ClipboardList },
  { v: "outro", l: "Outro", icon: ClipboardList },
];

const tipoLabel = (v: string) => TIPOS.find((t) => t.v === v)?.l ?? v;

export function InteracoesEmpresaPanel({ empresaId, canEdit = true }: Props) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortAsc, setSortAsc] = useState(false);
  const [form, setForm] = useState({
    tipo: "reuniao",
    assunto: "",
    descricao: "",
    data_interacao: new Date().toISOString().slice(0, 16),
    proxima_acao: "",
    proxima_acao_data: "",
  });

  const { data: interacoesRaw, isLoading } = useQuery({
    queryKey: ["empresa-interacoes", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresa_interacoes")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("data_interacao", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const interacoes = interacoesRaw ?? [];
  const termo = searchTerm.trim().toLowerCase();
  const filtered = termo
    ? interacoes.filter((i: any) =>
        (i.assunto && i.assunto.toLowerCase().includes(termo)) ||
        (i.descricao && i.descricao.toLowerCase().includes(termo)) ||
        (i.tipo && tipoLabel(i.tipo).toLowerCase().includes(termo)) ||
        (i.proxima_acao && i.proxima_acao.toLowerCase().includes(termo))
      )
    : [...interacoes];
  const sorted = sortAsc
    ? [...filtered].sort((a: any, b: any) => new Date(a.data_interacao).getTime() - new Date(b.data_interacao).getTime())
    : filtered;

  const reset = () => {
    setEditing(null);
    setForm({
      tipo: "reuniao", assunto: "", descricao: "",
      data_interacao: new Date().toISOString().slice(0, 16),
      proxima_acao: "", proxima_acao_data: "",
    });
  };

  const openNew = () => { reset(); setOpen(true); };
  const openEdit = (row: any) => {
    setEditing(row);
    setForm({
      tipo: row.tipo,
      assunto: row.assunto || "",
      descricao: row.descricao || "",
      data_interacao: row.data_interacao ? new Date(row.data_interacao).toISOString().slice(0, 16) : "",
      proxima_acao: row.proxima_acao || "",
      proxima_acao_data: row.proxima_acao_data || "",
    });
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const payload: any = {
        empresa_id: empresaId,
        tipo: form.tipo,
        assunto: form.assunto,
        descricao: form.descricao || null,
        data_interacao: new Date(form.data_interacao).toISOString(),
        proxima_acao: form.proxima_acao || null,
        proxima_acao_data: form.proxima_acao_data || null,
        responsavel_user_id: u.user?.id ?? null,
      };
      if (editing) {
        const { error } = await supabase.from("empresa_interacoes").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("empresa_interacoes").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Interação atualizada" : "Interação registrada");
      qc.invalidateQueries({ queryKey: ["empresa-interacoes", empresaId] });
      setOpen(false); reset();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("empresa_interacoes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Interação removida");
      qc.invalidateQueries({ queryKey: ["empresa-interacoes", empresaId] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="flex justify-end">
          <Button size="sm" onClick={openNew}><Plus className="mr-1 h-4 w-4" /> Nova interação</Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por assunto, descrição, tipo ou ação..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setSortAsc((p) => !p)}>
            <Calendar className="mr-1 h-4 w-4" />
            {sortAsc ? "Mais antigas primeiro" : "Mais recentes primeiro"}
          </Button>
          {canEdit && (
            <Button size="sm" onClick={openNew}><Plus className="mr-1 h-4 w-4" /> Nova interação</Button>
          )}
        </div>
      </div>

      {termo && (
        <p className="text-xs text-muted-foreground">
          {sorted.length} resultado{sorted.length !== 1 ? "s" : ""} encontrado{sorted.length !== 1 ? "s" : ""} para "{searchTerm.trim()}"
        </p>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : !sorted.length ? (
        <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">
          {termo ? "Nenhuma interação encontrada para a busca." : "Nenhuma interação registrada."}
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {sorted.map((i: any) => (
            <Card key={i.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge variant="secondary">{tipoLabel(i.tipo)}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(i.data_interacao).toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <p className="font-medium text-sm">{i.assunto}</p>
                    {i.descricao && <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{i.descricao}</p>}
                    {i.proxima_acao && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-primary">
                        <Calendar className="h-3 w-3" />
                        <span><strong>Próxima ação:</strong> {i.proxima_acao}{i.proxima_acao_data && ` — ${new Date(i.proxima_acao_data).toLocaleDateString("pt-BR")}`}</span>
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(i)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => { if (confirm("Remover interação?")) remove.mutate(i.id); }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Editar interação" : "Nova interação"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIPOS.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Data e hora</Label>
                <Input type="datetime-local" value={form.data_interacao} onChange={(e) => setForm({ ...form, data_interacao: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Assunto *</Label>
              <Input value={form.assunto} onChange={(e) => setForm({ ...form, assunto: e.target.value })} maxLength={200} />
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Textarea rows={4} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} maxLength={2000} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Próxima ação</Label>
                <Input value={form.proxima_acao} onChange={(e) => setForm({ ...form, proxima_acao: e.target.value })} maxLength={200} placeholder="Ex: enviar proposta" />
              </div>
              <div className="space-y-1">
                <Label>Data prevista</Label>
                <Input type="date" value={form.proxima_acao_data} onChange={(e) => setForm({ ...form, proxima_acao_data: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={() => save.mutate()} disabled={!form.assunto || save.isPending}>
              {save.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}