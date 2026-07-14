import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, Download, Search, KeyRound, Power, PowerOff, MessageSquare, Building2, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { EditarEmpresaForm } from "@/components/empresa/EditarEmpresaForm";
import { EditarLocalizacao } from "@/components/empresa/modulos/EditarLocalizacao";
import { EditarResponsavel } from "@/components/empresa/modulos/EditarResponsavel";
import { InteracoesEmpresaPanel } from "@/components/empresa/InteracoesEmpresaPanel";

export function AdminEmpresasPanel() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [porteFilter, setPorteFilter] = useState("todos");
  const [selected, setSelected] = useState<any | null>(null);
  const [pwdTarget, setPwdTarget] = useState<any | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const { data: empresas, isLoading } = useQuery({
    queryKey: ["admin-empresas-full"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresas")
        .select("id,nome,cnpj,setor,porte,conta_ativa,pct_preenchimento,criado_em,user_id,descricao,natureza_juridica,regime_tributario")
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: portes } = useQuery({
    queryKey: ["lookup-portes-admin"],
    queryFn: async () => (await supabase.from("portes").select("*")).data ?? [],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (empresas ?? []).filter((e: any) => {
      const ativo = e.conta_ativa !== false;
      if (statusFilter === "ativo" && !ativo) return false;
      if (statusFilter === "inativo" && ativo) return false;
      if (porteFilter !== "todos" && e.porte !== porteFilter) return false;
      if (!q) return true;
      return (
        e.nome?.toLowerCase().includes(q) ||
        e.cnpj?.toLowerCase().includes(q) ||
        e.setor?.toLowerCase().includes(q)
      );
    });
  }, [empresas, search, statusFilter, porteFilter]);

  const toggleStatus = useMutation({
    mutationFn: async (e: any) => {
      const novoAtivo = !(e.conta_ativa !== false);
      const { error } = await supabase.from("empresas").update({ conta_ativa: novoAtivo }).eq("id", e.id);
      if (error) throw error;
      return novoAtivo ? "ativa" : "inativa";
    },
    onSuccess: (novo) => {
      toast.success(`Empresa marcada como ${novo}`);
      qc.invalidateQueries({ queryKey: ["admin-empresas-full"] });
      qc.invalidateQueries({ queryKey: ["admin-empresas"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const reenviarAcesso = async (userId: string | null) => {
    if (!userId) return toast.error("Empresa sem usuário vinculado");
    try {
      const { data, error } = await supabase.functions.invoke("admin-gestao-usuarios", {
        body: { action: "send_recovery", user_id: userId },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("E-mail de recuperação enviado");
    } catch (e: any) {
      toast.error("Erro: " + (e.message || ""));
    }
  };

  const definirSenha = async () => {
    if (!pwdTarget?.user_id) { toast.error("Empresa sem usuário vinculado"); return; }
    if (novaSenha.length < 6) { toast.error("Senha precisa ter ao menos 6 caracteres"); return; }
    setSavingPwd(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-gestao-usuarios", {
        body: { action: "reset_password", user_id: pwdTarget.user_id, password: novaSenha },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success(`Senha de ${pwdTarget.nome} redefinida`);
      setPwdTarget(null);
      setNovaSenha("");
    } catch (e: any) {
      toast.error("Erro: " + (e.message || ""));
    } finally {
      setSavingPwd(false);
    }
  };

  const exportarCSV = () => {
    if (!filtered.length) return;
    const headers = ["nome","cnpj","setor","porte","conta_ativa","pct_preenchimento","criado_em"];
    const csv = [
      headers.join(","),
      ...filtered.map((r: any) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `empresas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <div className="p-4 flex flex-wrap items-center gap-2 border-b">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar nome, CNPJ, setor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="todos">Todos status</option>
          <option value="ativo">Ativas</option>
          <option value="inativo">Inativas</option>
        </select>
        <select
          value={porteFilter}
          onChange={(e) => setPorteFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="todos">Todos portes</option>
          {(portes ?? []).map((p: any) => <option key={p.codigo} value={p.codigo}>{p.nome}</option>)}
        </select>
        <Button variant="outline" size="sm" onClick={exportarCSV}>
          <Download className="mr-2 h-4 w-4" /> CSV
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Setor</TableHead>
              <TableHead>Porte</TableHead>
              <TableHead>Completude</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">Carregando...</TableCell></TableRow>
            )}
            {!isLoading && !filtered.length && (
              <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">Nenhuma empresa encontrada.</TableCell></TableRow>
            )}
            {filtered.map((e: any) => {
              const ativo = e.conta_ativa !== false;
              return (
              <TableRow key={e.id}>
                <TableCell className="font-medium">{e.nome}</TableCell>
                <TableCell className="text-xs">{e.cnpj || "—"}</TableCell>
                <TableCell className="text-xs">{e.setor || "—"}</TableCell>
                <TableCell className="text-xs">{e.porte || "—"}</TableCell>
                <TableCell><Badge variant="outline">{e.pct_preenchimento ?? 0}%</Badge></TableCell>
                <TableCell>
                  <Badge variant={ativo ? "default" : "secondary"}>{ativo ? "ativa" : "inativa"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" title="Ver detalhes" onClick={() => setSelected(e)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Reenviar acesso"
                      onClick={() => reenviarAcesso(e.user_id)}>
                      <KeyRound className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Definir senha manualmente"
                      onClick={() => { setPwdTarget(e); setNovaSenha(""); }}
                      disabled={!e.user_id}>
                      <Lock className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost"
                      title={ativo ? "Inativar" : "Ativar"}
                      onClick={() => { if (confirm(`Confirmar ${ativo ? "inativação" : "ativação"} de ${e.nome}?`)) toggleStatus.mutate(e); }}>
                      {ativo ? <PowerOff className="h-4 w-4 text-destructive" /> : <Power className="h-4 w-4 text-accent" />}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> {selected.nome}</SheetTitle>
                <SheetDescription>
                  {selected.cnpj || "Sem CNPJ"} · {selected.setor || "—"} · Completude {selected.pct_preenchimento ?? 0}%
                </SheetDescription>
              </SheetHeader>
              <Tabs defaultValue="dados" className="mt-4">
                <TabsList className="w-full justify-start overflow-x-auto">
                  <TabsTrigger value="dados">Dados</TabsTrigger>
                  <TabsTrigger value="responsavel">Responsável</TabsTrigger>
                  <TabsTrigger value="localizacao">Localização</TabsTrigger>
                  <TabsTrigger value="interacoes"><MessageSquare className="mr-1 h-3.5 w-3.5" /> Interações</TabsTrigger>
                </TabsList>
                <TabsContent value="dados" className="mt-4">
                  <EditarEmpresaForm empresa={selected} />
                </TabsContent>
                <TabsContent value="responsavel" className="mt-4">
                  <EditarResponsavel empresaId={selected.id} />
                </TabsContent>
                <TabsContent value="localizacao" className="mt-4">
                  <EditarLocalizacao empresaId={selected.id} />
                </TabsContent>
                <TabsContent value="interacoes" className="mt-4">
                  <InteracoesEmpresaPanel empresaId={selected.id} canEdit />
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!pwdTarget} onOpenChange={(o) => { if (!o) { setPwdTarget(null); setNovaSenha(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Definir nova senha</DialogTitle>
            <DialogDescription>
              {pwdTarget?.nome} — a empresa poderá entrar imediatamente com a senha definida.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); definirSenha(); }} className="space-y-3">
            <div className="space-y-2">
              <Label>Nova senha * (mín. 6)</Label>
              <Input type="text" required minLength={6} value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Ex.: Hub@2026" autoFocus />
              <p className="text-xs text-muted-foreground">
                Recomendado pedir à empresa para trocar no primeiro acesso.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline"
                onClick={() => { setPwdTarget(null); setNovaSenha(""); }}>Cancelar</Button>
              <Button type="submit" disabled={savingPwd}>
                {savingPwd ? "Salvando..." : "Definir senha"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}