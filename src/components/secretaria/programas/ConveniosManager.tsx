import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, GraduationCap, Building2, Users, RefreshCw } from "lucide-react";

interface Instituicao { id: string; nome: string; tipo: string; contato_nome: string | null; contato_email: string | null; contato_telefone: string | null; }
interface Convenio { id: string; instituicao_id: string; titulo: string; descricao: string | null; data_inicio: string | null; data_fim: string | null; status: string; }
interface Turma { id: string; convenio_id: string; curso_id: string | null; nome_turma: string; data_inicio: string | null; data_fim: string | null; vagas: number | null; alunos_formados: number | null; status: string; }

const TIPOS_INST = [
  { v: "senai", l: "SENAI" },
  { v: "if", l: "IF" },
  { v: "universidade", l: "Universidade" },
  { v: "escola_tecnica", l: "Escola Técnica" },
  { v: "outro", l: "Outro" },
];

export function ConveniosManager() {
  const [insts, setInsts] = useState<Instituicao[]>([]);
  const [convs, setConvs] = useState<Convenio[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [cursos, setCursos] = useState<{ id: string; nome: string }[]>([]);
  const [editInst, setEditInst] = useState<Partial<Instituicao> | null>(null);
  const [editConv, setEditConv] = useState<Partial<Convenio> | null>(null);
  const [editTurma, setEditTurma] = useState<Partial<Turma> | null>(null);
  const [expandedInst, setExpandedInst] = useState<string | null>(null);

  const load = async () => {
    const [i, c, t, cu] = await Promise.all([
      supabase.from("instituicoes_ensino").select("*").order("nome"),
      supabase.from("convenios").select("*").order("criado_em", { ascending: false }),
      supabase.from("turmas").select("*").order("criado_em", { ascending: false }),
      supabase.from("cursos_catalogo").select("id, nome").order("nome"),
    ]);
    setInsts((i.data as Instituicao[]) || []);
    setConvs((c.data as Convenio[]) || []);
    setTurmas((t.data as Turma[]) || []);
    setCursos((cu.data as any) || []);
  };
  useEffect(() => { load(); }, []);

  const saveInst = async () => {
    if (!editInst?.nome) return toast.error("Informe o nome");
    const { error } = editInst.id
      ? await supabase.from("instituicoes_ensino").update(editInst).eq("id", editInst.id)
      : await supabase.from("instituicoes_ensino").insert(editInst as any);
    if (error) return toast.error(error.message);
    toast.success("Instituição salva"); setEditInst(null); load();
  };

  const saveConv = async () => {
    if (!editConv?.titulo || !editConv?.instituicao_id) return toast.error("Preencha título e instituição");
    const { error } = editConv.id
      ? await supabase.from("convenios").update(editConv).eq("id", editConv.id)
      : await supabase.from("convenios").insert(editConv as any);
    if (error) return toast.error(error.message);
    toast.success("Convênio salvo"); setEditConv(null); load();
  };

  const saveTurma = async () => {
    if (!editTurma?.nome_turma || !editTurma?.convenio_id) return toast.error("Preencha turma e convênio");
    const { error } = editTurma.id
      ? await supabase.from("turmas").update(editTurma).eq("id", editTurma.id)
      : await supabase.from("turmas").insert(editTurma as any);
    if (error) return toast.error(error.message);
    toast.success("Turma salva"); setEditTurma(null); load();
  };

  const reconciliar = async (turma: Turma) => {
    if (!turma.curso_id) return toast.error("Turma sem curso vinculado");
    const { data, error } = await supabase.from("candidato_cursos")
      .update({ status: "concluido" })
      .eq("curso_id", turma.curso_id)
      .neq("status", "concluido")
      .select("id");
    if (error) return toast.error(error.message);
    toast.success(`${data?.length || 0} candidato(s) reconciliado(s) como concluído`);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Dialog open={!!editInst} onOpenChange={(o) => !o && setEditInst(null)}>
          <DialogTrigger asChild><Button onClick={() => setEditInst({ tipo: "outro" })}><Plus className="h-4 w-4 mr-2" />Nova instituição</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editInst?.id ? "Editar" : "Nova"} instituição</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Nome</Label><Input value={editInst?.nome || ""} onChange={e => setEditInst({ ...editInst, nome: e.target.value })} /></div>
              <div><Label>Tipo</Label>
                <Select value={editInst?.tipo} onValueChange={v => setEditInst({ ...editInst, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TIPOS_INST.map(t => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Contato</Label><Input value={editInst?.contato_nome || ""} onChange={e => setEditInst({ ...editInst, contato_nome: e.target.value })} /></div>
                <div><Label>Telefone</Label><Input value={editInst?.contato_telefone || ""} onChange={e => setEditInst({ ...editInst, contato_telefone: e.target.value })} /></div>
                <div className="col-span-2"><Label>E-mail</Label><Input value={editInst?.contato_email || ""} onChange={e => setEditInst({ ...editInst, contato_email: e.target.value })} /></div>
              </div>
            </div>
            <DialogFooter><Button onClick={saveInst}>Salvar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {insts.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">Nenhuma instituição cadastrada.</CardContent></Card>
      ) : insts.map(inst => {
        const instConvs = convs.filter(c => c.instituicao_id === inst.id);
        const expanded = expandedInst === inst.id;
        return (
          <Card key={inst.id}>
            <CardHeader className="pb-2 cursor-pointer" onClick={() => setExpandedInst(expanded ? null : inst.id)}>
              <div className="flex justify-between items-center">
                <CardTitle className="text-base flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-primary" /> {inst.nome}
                  <Badge variant="outline">{TIPOS_INST.find(t => t.v === inst.tipo)?.l || inst.tipo}</Badge>
                </CardTitle>
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="outline" onClick={() => setEditInst(inst)}>Editar</Button>
                  <Button size="sm" onClick={() => setEditConv({ instituicao_id: inst.id, status: "ativo" })}><Plus className="h-3 w-3 mr-1" />Convênio</Button>
                </div>
              </div>
              {(inst.contato_nome || inst.contato_email) && (
                <p className="text-xs text-muted-foreground">{inst.contato_nome} • {inst.contato_email} • {inst.contato_telefone}</p>
              )}
            </CardHeader>
            {expanded && (
              <CardContent className="space-y-3">
                {instConvs.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum convênio.</p> :
                  instConvs.map(conv => {
                    const convTurmas = turmas.filter(t => t.convenio_id === conv.id);
                    return (
                      <div key={conv.id} className="border rounded p-3 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium flex items-center gap-2"><Building2 className="h-4 w-4" /> {conv.titulo}
                              <Badge variant={conv.status === "ativo" ? "default" : "secondary"}>{conv.status}</Badge>
                            </p>
                            {conv.descricao && <p className="text-xs text-muted-foreground">{conv.descricao}</p>}
                            <p className="text-xs text-muted-foreground">{conv.data_inicio || "?"} → {conv.data_fim || "?"}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => setEditConv(conv)}>Editar</Button>
                            <Button size="sm" onClick={() => setEditTurma({ convenio_id: conv.id, status: "planejada" })}><Plus className="h-3 w-3 mr-1" />Turma</Button>
                          </div>
                        </div>
                        {convTurmas.length > 0 && (
                          <div className="space-y-1 pl-4 border-l-2">
                            {convTurmas.map(t => {
                              const cursoNome = cursos.find(c => c.id === t.curso_id)?.nome;
                              return (
                                <div key={t.id} className="flex justify-between items-center text-sm">
                                  <div>
                                    <span className="font-medium">{t.nome_turma}</span>
                                    {cursoNome && <span className="text-muted-foreground"> · {cursoNome}</span>}
                                    <span className="text-xs text-muted-foreground"> · {t.status}</span>
                                    {!!t.alunos_formados && <span className="ml-2 text-xs"><Users className="inline h-3 w-3" /> {t.alunos_formados}/{t.vagas}</span>}
                                  </div>
                                  <div className="flex gap-1">
                                    <Button size="sm" variant="ghost" onClick={() => setEditTurma(t)}>Editar</Button>
                                    {t.status === "concluida" && t.curso_id && (
                                      <Button size="sm" variant="outline" onClick={() => reconciliar(t)}><RefreshCw className="h-3 w-3 mr-1" />Reconciliar</Button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </CardContent>
            )}
          </Card>
        );
      })}

      {/* Dialog Convênio */}
      <Dialog open={!!editConv} onOpenChange={(o) => !o && setEditConv(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editConv?.id ? "Editar" : "Novo"} convênio</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Título</Label><Input value={editConv?.titulo || ""} onChange={e => setEditConv({ ...editConv, titulo: e.target.value })} /></div>
            <div><Label>Descrição</Label><Textarea rows={3} value={editConv?.descricao || ""} onChange={e => setEditConv({ ...editConv, descricao: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Início</Label><Input type="date" value={editConv?.data_inicio || ""} onChange={e => setEditConv({ ...editConv, data_inicio: e.target.value })} /></div>
              <div><Label>Fim</Label><Input type="date" value={editConv?.data_fim || ""} onChange={e => setEditConv({ ...editConv, data_fim: e.target.value })} /></div>
              <div><Label>Status</Label>
                <Select value={editConv?.status} onValueChange={v => setEditConv({ ...editConv, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="encerrado">Encerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter><Button onClick={saveConv}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Turma */}
      <Dialog open={!!editTurma} onOpenChange={(o) => !o && setEditTurma(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editTurma?.id ? "Editar" : "Nova"} turma</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nome da turma</Label><Input value={editTurma?.nome_turma || ""} onChange={e => setEditTurma({ ...editTurma, nome_turma: e.target.value })} /></div>
            <div><Label>Curso</Label>
              <Select value={editTurma?.curso_id || ""} onValueChange={v => setEditTurma({ ...editTurma, curso_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione um curso" /></SelectTrigger>
                <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Início</Label><Input type="date" value={editTurma?.data_inicio || ""} onChange={e => setEditTurma({ ...editTurma, data_inicio: e.target.value })} /></div>
              <div><Label>Fim</Label><Input type="date" value={editTurma?.data_fim || ""} onChange={e => setEditTurma({ ...editTurma, data_fim: e.target.value })} /></div>
              <div><Label>Vagas</Label><Input type="number" value={editTurma?.vagas ?? 0} onChange={e => setEditTurma({ ...editTurma, vagas: Number(e.target.value) })} /></div>
              <div><Label>Formados</Label><Input type="number" value={editTurma?.alunos_formados ?? 0} onChange={e => setEditTurma({ ...editTurma, alunos_formados: Number(e.target.value) })} /></div>
              <div className="col-span-2"><Label>Status</Label>
                <Select value={editTurma?.status} onValueChange={v => setEditTurma({ ...editTurma, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planejada">Planejada</SelectItem>
                    <SelectItem value="em_andamento">Em andamento</SelectItem>
                    <SelectItem value="concluida">Concluída</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter><Button onClick={saveTurma}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}