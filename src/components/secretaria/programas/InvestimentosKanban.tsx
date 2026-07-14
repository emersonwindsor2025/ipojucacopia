import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Briefcase, TrendingUp, CheckCircle2, Building2 } from "lucide-react";

interface Lead {
  id: string;
  empresa_nome: string;
  cnpj: string | null;
  setor: string | null;
  contato_nome: string | null;
  contato_email: string | null;
  contato_telefone: string | null;
  origem: string | null;
  status: string;
  potencial_empregos: number | null;
  investimento_estimado_faixa: string | null;
  observacoes: string | null;
}

const COLUMNS = [
  { key: "novo", label: "Novo" },
  { key: "qualificado", label: "Qualificado" },
  { key: "negociacao", label: "Em Negociação" },
  { key: "instalado", label: "Instalado" },
  { key: "descartado", label: "Descartado" },
];

const empty: Partial<Lead> = { empresa_nome: "", status: "novo", potencial_empregos: 0 };

export function InvestimentosKanban() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [editing, setEditing] = useState<Partial<Lead> | null>(null);

  const load = async () => {
    const { data } = await supabase.from("leads_investimento").select("*").order("criado_em", { ascending: false });
    setLeads((data as Lead[]) || []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing?.empresa_nome) return toast.error("Informe a empresa");
    const payload = { ...editing };
    const { error } = editing.id
      ? await supabase.from("leads_investimento").update(payload).eq("id", editing.id)
      : await supabase.from("leads_investimento").insert(payload as any);
    if (error) return toast.error(error.message);
    toast.success("Lead salvo");
    setEditing(null);
    load();
  };

  const onDrop = async (e: React.DragEvent, status: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (!id) return;
    setLeads(prev => prev.map(l => l.id === id ? { ...l, status } : l));
    const { error } = await supabase.from("leads_investimento").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); load(); }
  };

  const kpis = useMemo(() => ({
    total: leads.length,
    empregos: leads.reduce((a, l) => a + (l.potencial_empregos || 0), 0),
    negociacao: leads.filter(l => l.status === "negociacao").length,
    instalados: leads.filter(l => l.status === "instalado").length,
  }), [leads]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="pt-4 text-center"><Briefcase className="mx-auto h-6 w-6 text-primary mb-1" /><p className="text-2xl font-bold">{kpis.total}</p><p className="text-xs text-muted-foreground">Total leads</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><TrendingUp className="mx-auto h-6 w-6 text-primary mb-1" /><p className="text-2xl font-bold">{kpis.empregos.toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Potencial empregos</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><Building2 className="mx-auto h-6 w-6 text-primary mb-1" /><p className="text-2xl font-bold">{kpis.negociacao}</p><p className="text-xs text-muted-foreground">Em negociação</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><CheckCircle2 className="mx-auto h-6 w-6 text-primary mb-1" /><p className="text-2xl font-bold">{kpis.instalados}</p><p className="text-xs text-muted-foreground">Instalados</p></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditing({ ...empty })}><Plus className="h-4 w-4 mr-2" />Novo lead</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>{editing?.id ? "Editar" : "Novo"} lead</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Empresa</Label><Input value={editing?.empresa_nome || ""} onChange={e => setEditing({ ...editing, empresa_nome: e.target.value })} /></div>
                <div><Label>CNPJ</Label><Input value={editing?.cnpj || ""} onChange={e => setEditing({ ...editing, cnpj: e.target.value })} /></div>
                <div><Label>Setor</Label><Input value={editing?.setor || ""} onChange={e => setEditing({ ...editing, setor: e.target.value })} /></div>
                <div><Label>Origem</Label><Input placeholder="Feira, indicação..." value={editing?.origem || ""} onChange={e => setEditing({ ...editing, origem: e.target.value })} /></div>
                <div><Label>Contato (nome)</Label><Input value={editing?.contato_nome || ""} onChange={e => setEditing({ ...editing, contato_nome: e.target.value })} /></div>
                <div><Label>Telefone</Label><Input value={editing?.contato_telefone || ""} onChange={e => setEditing({ ...editing, contato_telefone: e.target.value })} /></div>
                <div><Label>E-mail</Label><Input value={editing?.contato_email || ""} onChange={e => setEditing({ ...editing, contato_email: e.target.value })} /></div>
                <div><Label>Status</Label>
                  <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{COLUMNS.map(c => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Potencial empregos</Label><Input type="number" value={editing?.potencial_empregos ?? 0} onChange={e => setEditing({ ...editing, potencial_empregos: Number(e.target.value) })} /></div>
                <div><Label>Investimento (faixa)</Label><Input placeholder="R$ 5M-10M" value={editing?.investimento_estimado_faixa || ""} onChange={e => setEditing({ ...editing, investimento_estimado_faixa: e.target.value })} /></div>
              </div>
              <div><Label>Observações</Label><Textarea rows={3} value={editing?.observacoes || ""} onChange={e => setEditing({ ...editing, observacoes: e.target.value })} /></div>
            </div>
            <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {COLUMNS.map(col => {
          const colLeads = leads.filter(l => l.status === col.key);
          return (
            <div key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, col.key)}
              className="bg-muted/30 rounded-lg p-2 min-h-[200px]">
              <div className="flex justify-between items-center mb-2 px-1">
                <p className="text-sm font-semibold">{col.label}</p>
                <span className="text-xs text-muted-foreground">{colLeads.length}</span>
              </div>
              <div className="space-y-2">
                {colLeads.map(l => (
                  <Card key={l.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
                    onClick={() => setEditing(l)}
                    className="cursor-grab active:cursor-grabbing hover:border-primary">
                    <CardContent className="p-3 space-y-1">
                      <p className="font-medium text-sm">{l.empresa_nome}</p>
                      {l.setor && <p className="text-xs text-muted-foreground">{l.setor}</p>}
                      <div className="flex justify-between text-xs">
                        {!!l.potencial_empregos && <span>{l.potencial_empregos} empregos</span>}
                        {l.investimento_estimado_faixa && <span className="text-primary font-medium">{l.investimento_estimado_faixa}</span>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}