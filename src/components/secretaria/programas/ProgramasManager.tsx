import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Users2, Pencil, Calendar } from "lucide-react";

interface Programa {
  id: string;
  nome: string;
  tipo: string;
  descricao: string | null;
  publico_alvo: string | null;
  inscricoes_inicio: string | null;
  inscricoes_fim: string | null;
  vagas_total: number | null;
  status: string;
}

const TIPOS = [
  { v: "capacitacao", l: "Capacitação" },
  { v: "incentivo_fiscal", l: "Incentivo Fiscal" },
  { v: "edital", l: "Edital" },
  { v: "outro", l: "Outro" },
];
const STATUS = [
  { v: "rascunho", l: "Rascunho", c: "bg-muted text-foreground" },
  { v: "aberto", l: "Inscrições Abertas", c: "bg-primary text-primary-foreground" },
  { v: "encerrado", l: "Encerrado", c: "bg-secondary text-secondary-foreground" },
];

const empty: Partial<Programa> = { nome: "", tipo: "capacitacao", status: "rascunho", vagas_total: 0 };

export function ProgramasManager() {
  const [items, setItems] = useState<Programa[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Programa> | null>(null);
  const [detail, setDetail] = useState<Programa | null>(null);
  const [inscritos, setInscritos] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("programas").select("*").order("criado_em", { ascending: false });
    setItems((data as Programa[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing?.nome) return toast.error("Informe o nome");
    const payload = { ...editing };
    const { error } = editing.id
      ? await supabase.from("programas").update(payload).eq("id", editing.id)
      : await supabase.from("programas").insert(payload as any);
    if (error) return toast.error(error.message);
    toast.success("Programa salvo");
    setEditing(null);
    load();
  };

  const openDetail = async (p: Programa) => {
    setDetail(p);
    const { data } = await supabase
      .from("inscricoes_programas")
      .select("id, status, criado_em, empresa_id, empresas(nome, cnpj)")
      .eq("programa_id", p.id);
    setInscritos(data || []);
  };

  const setInscricaoStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("inscricoes_programas").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setInscritos(prev => prev.map(i => i.id === id ? { ...i, status } : i));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{items.length} programa(s)</p>
        <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditing({ ...empty })}><Plus className="h-4 w-4 mr-2" />Novo programa</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>{editing?.id ? "Editar" : "Novo"} programa</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Nome</Label><Input value={editing?.nome || ""} onChange={e => setEditing({ ...editing, nome: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Tipo</Label>
                  <Select value={editing?.tipo} onValueChange={v => setEditing({ ...editing, tipo: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIPOS.map(t => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Status</Label>
                  <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUS.map(t => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Público-alvo</Label><Input value={editing?.publico_alvo || ""} onChange={e => setEditing({ ...editing, publico_alvo: e.target.value })} /></div>
              <div><Label>Descrição</Label><Textarea rows={3} value={editing?.descricao || ""} onChange={e => setEditing({ ...editing, descricao: e.target.value })} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Início inscrições</Label><Input type="date" value={editing?.inscricoes_inicio || ""} onChange={e => setEditing({ ...editing, inscricoes_inicio: e.target.value })} /></div>
                <div><Label>Fim inscrições</Label><Input type="date" value={editing?.inscricoes_fim || ""} onChange={e => setEditing({ ...editing, inscricoes_fim: e.target.value })} /></div>
                <div><Label>Vagas</Label><Input type="number" value={editing?.vagas_total ?? 0} onChange={e => setEditing({ ...editing, vagas_total: Number(e.target.value) })} /></div>
              </div>
            </div>
            <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? <p>Carregando…</p> : items.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">Nenhum programa cadastrado.</CardContent></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {items.map(p => {
            const st = STATUS.find(s => s.v === p.status) || STATUS[0];
            const tp = TIPOS.find(t => t.v === p.tipo)?.l || p.tipo;
            return (
              <Card key={p.id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-base">{p.nome}</CardTitle>
                    <Badge className={st.c}>{st.l}</Badge>
                  </div>
                  <Badge variant="outline" className="w-fit">{tp}</Badge>
                </CardHeader>
                <CardContent className="flex-1 space-y-2 text-sm">
                  {p.descricao && <p className="text-muted-foreground line-clamp-3">{p.descricao}</p>}
                  {(p.inscricoes_inicio || p.inscricoes_fim) && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {p.inscricoes_inicio || "?"} → {p.inscricoes_fim || "?"}
                    </p>
                  )}
                  {!!p.vagas_total && <p className="text-xs">Vagas: {p.vagas_total}</p>}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(p)}><Pencil className="h-3 w-3 mr-1" />Editar</Button>
                    <Button size="sm" variant="outline" onClick={() => openDetail(p)}><Users2 className="h-3 w-3 mr-1" />Inscritos</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{detail?.nome} — Inscritos</DialogTitle></DialogHeader>
          {inscritos.length === 0 ? <p className="text-muted-foreground">Nenhuma empresa inscrita ainda.</p> : (
            <div className="space-y-2 max-h-96 overflow-auto">
              {inscritos.map((i: any) => (
                <div key={i.id} className="flex justify-between items-center border rounded p-2">
                  <div>
                    <p className="font-medium">{i.empresas?.nome || "Empresa"}</p>
                    <p className="text-xs text-muted-foreground">{i.empresas?.cnpj}</p>
                  </div>
                  <Select value={i.status} onValueChange={v => setInscricaoStatus(i.id, v)}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inscrito">Inscrito</SelectItem>
                      <SelectItem value="aprovado">Aprovado</SelectItem>
                      <SelectItem value="reprovado">Reprovado</SelectItem>
                      <SelectItem value="concluido">Concluído</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}