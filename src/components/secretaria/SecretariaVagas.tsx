import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Users, Eye, Sparkles, Loader2, Brain, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { VagaPerfilamentoPanel } from "@/components/secretaria/VagaPerfilamentoPanel";
import { CadastrarEmpresaDialog } from "@/components/secretaria/CadastrarEmpresaDialog";
import { EditarVagaDialog } from "@/components/secretaria/EditarVagaDialog";
import { CBOCombobox, CBOBadge } from "@/components/CBOCombobox";
import type { SecretariaView } from "@/pages/SecretariaDashboard";

interface Props {
  onOpenKanban: (v: SecretariaView) => void;
}

export function SecretariaVagas({ onOpenKanban }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [area, setArea] = useState("");
  const [nivel, setNivel] = useState("");
  const [modalidade, setModalidade] = useState("presencial");
  const [salarioFaixa, setSalarioFaixa] = useState("");
  const [empresaId, setEmpresaId] = useState("");
  const [cboCodigo, setCboCodigo] = useState("");
  const [cboTitulo, setCboTitulo] = useState("");
  const [briefingVagaId, setBriefingVagaId] = useState<string | null>(null);
  const [briefingContent, setBriefingContent] = useState("");
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [perfilVagaId, setPerfilVagaId] = useState<string | null>(null);
  const [empresaDialogOpen, setEmpresaDialogOpen] = useState(false);
  const [vagaParaExcluir, setVagaParaExcluir] = useState<{ id: string; titulo: string } | null>(null);
  const [vagaEditando, setVagaEditando] = useState<any | null>(null);

  const { data: vagas } = useQuery({
    queryKey: ["sec-vagas-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vagas")
        .select("*, empresas(nome), candidaturas(id)")
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: empresas } = useQuery({
    queryKey: ["sec-empresas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("id, nome");
      if (error) throw error;
      return data;
    },
  });

  const criarVaga = useMutation({
    mutationFn: async () => {
      if (!empresaId) throw new Error("Selecione uma empresa");
      const { error } = await supabase.from("vagas").insert({
        empresa_id: empresaId,
        titulo,
        descricao: descricao || null,
        area: area || null,
        nivel: nivel || null,
        modalidade,
        salario_faixa: salarioFaixa || null,
        cbo_codigo: cboCodigo || null,
        cbo_titulo: cboTitulo || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vaga criada!");
      queryClient.invalidateQueries({ queryKey: ["sec-vagas-list"] });
      setDialogOpen(false);
      setTitulo(""); setDescricao(""); setArea(""); setNivel(""); setSalarioFaixa(""); setEmpresaId("");
      setCboCodigo(""); setCboTitulo("");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const gerarBriefing = async (vagaId: string) => {
    setBriefingVagaId(vagaId);
    setBriefingLoading(true);
    setBriefingContent("");
    try {
      const { data, error } = await supabase.functions.invoke("gerar-briefing-vaga", {
        body: { vaga_id: vagaId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setBriefingContent(data.briefing);
    } catch (err: any) {
      toast.error(err.message || "Erro ao gerar briefing");
      setBriefingVagaId(null);
    } finally {
      setBriefingLoading(false);
    }
  };

  const excluirVaga = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vagas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vaga excluída");
      queryClient.invalidateQueries({ queryKey: ["sec-vagas-list"] });
      setVagaParaExcluir(null);
    },
    onError: (err: any) => toast.error(err.message || "Falha ao excluir vaga"),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Gestão de Vagas</h2>
          <p className="text-sm text-muted-foreground">{vagas?.length ?? 0} vagas cadastradas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEmpresaDialogOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Nova Empresa
          </Button>
          <Dialog
            open={dialogOpen}
            onOpenChange={(o) => {
              setDialogOpen(o);
              if (!o) setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
            }}
          >
          <DialogTrigger asChild>
            <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Plus className="mr-1 h-4 w-4" /> Nova Vaga
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Cadastro rápido de vaga</DialogTitle></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); criarVaga.mutate(); }} className="space-y-4">
              <div className="space-y-2">
                <Label>Empresa *</Label>
                <select
                  required
                  value={empresaId}
                  onChange={(e) => setEmpresaId(e.target.value)}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="" disabled>Selecione a empresa</option>
                  {empresas?.filter((e) => e.id && e.nome).map((e) => (
                    <option key={e.id} value={e.id}>{e.nome}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2"><Label>Título *</Label><Input required value={titulo} onChange={(e) => setTitulo(e.target.value)} /></div>
              <div className="space-y-2">
                <Label>Profissão (CBO) *</Label>
                <CBOCombobox
                  codigo={cboCodigo}
                  titulo={cboTitulo}
                  onChange={(c, t) => {
                    setCboCodigo(c);
                    setCboTitulo(t);
                    if (t && !titulo) setTitulo(t);
                  }}
                />
              </div>
              <div className="space-y-2"><Label>Descrição</Label><Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Área</Label><Input value={area} onChange={(e) => setArea(e.target.value)} /></div>
                <div className="space-y-2"><Label>Nível</Label><Input value={nivel} onChange={(e) => setNivel(e.target.value)} placeholder="Júnior, Pleno..." /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Modalidade</Label>
                  <Select value={modalidade} onValueChange={setModalidade}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent
                      onCloseAutoFocus={(e) => {
                        e.preventDefault();
                        setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
                      }}
                    >
                      <SelectItem value="presencial">Presencial</SelectItem>
                      <SelectItem value="remoto">Remoto</SelectItem>
                      <SelectItem value="hibrido">Híbrido</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Faixa salarial</Label><Input value={salarioFaixa} onChange={(e) => setSalarioFaixa(e.target.value)} /></div>
              </div>
              <Button type="submit" className="w-full" disabled={criarVaga.isPending}>
                {criarVaga.isPending ? "Criando..." : "Criar vaga"}
              </Button>
            </form>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Área</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Inscritos</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vagas?.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-medium">
                  <div className="flex flex-col gap-1">
                    <span>{v.titulo}</span>
                    <CBOBadge codigo={v.cbo_codigo} titulo={v.cbo_titulo} className="w-fit" />
                  </div>
                </TableCell>
                <TableCell>{(v.empresas as any)?.nome}</TableCell>
                <TableCell>{v.area || "—"}</TableCell>
                <TableCell>
                  <Badge variant={v.status === "aberta" ? "default" : "secondary"}>{v.status}</Badge>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="outline">
                    <Users className="mr-1 h-3 w-3" />
                    {(v.candidaturas as any[])?.length ?? 0}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setVagaEditando(v)}>
                      <Pencil className="h-4 w-4 mr-1" /> Editar
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onOpenKanban("kanban")}>
                      <Eye className="h-4 w-4 mr-1" /> Ver
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => gerarBriefing(v.id)}
                      className="text-secondary"
                    >
                      <Sparkles className="h-4 w-4 mr-1" /> Briefing IA
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPerfilVagaId(v.id)}
                      className="text-primary"
                    >
                      <Brain className="h-4 w-4 mr-1" /> Perfil IA
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setVagaParaExcluir({ id: v.id, titulo: v.titulo })}
                      className="text-destructive hover:text-destructive"
                      title="Excluir vaga"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!vagas?.length && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Nenhuma vaga cadastrada
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Briefing Dialog */}
      <Dialog open={!!briefingVagaId} onOpenChange={(o) => !o && setBriefingVagaId(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-secondary" /> Briefing IA
            </DialogTitle>
          </DialogHeader>
          {briefingLoading ? (
            <div className="flex flex-col items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-secondary mb-3" />
              <p className="text-sm text-muted-foreground">Analisando candidatos e gerando briefing...</p>
            </div>
          ) : (
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm">
              {briefingContent}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <VagaPerfilamentoPanel vagaId={perfilVagaId} onClose={() => setPerfilVagaId(null)} />
      <CadastrarEmpresaDialog
        open={empresaDialogOpen}
        onOpenChange={setEmpresaDialogOpen}
        onCreated={(id) => setEmpresaId(id)}
      />

      <AlertDialog
        open={!!vagaParaExcluir}
        onOpenChange={(o) => !o && !excluirVaga.isPending && setVagaParaExcluir(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta vaga?</AlertDialogTitle>
            <AlertDialogDescription>
              A vaga <strong>{vagaParaExcluir?.titulo}</strong> e tudo associado a ela
              (candidaturas, convites de perfil, scores e perfil-alvo) serão removidos
              em definitivo. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluirVaga.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (vagaParaExcluir) excluirVaga.mutate(vagaParaExcluir.id);
              }}
              disabled={excluirVaga.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {excluirVaga.isPending && <Loader2 className="h-3 w-3 animate-spin mr-2" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <EditarVagaDialog
        open={!!vagaEditando}
        onOpenChange={(o) => !o && setVagaEditando(null)}
        vaga={vagaEditando}
        empresas={empresas}
      />
    </div>
  );
}
