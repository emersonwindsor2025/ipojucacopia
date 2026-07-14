import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Plus, Trash2, Video, FileText, HelpCircle, Upload, GripVertical } from "lucide-react";
import { toast } from "sonner";

const TIPO_ICON: Record<string, any> = { video_url: Video, video_upload: Upload, texto: FileText, quiz: HelpCircle };
const TIPO_LABEL: Record<string, string> = { video_url: "Vídeo (URL)", video_upload: "Vídeo (upload)", texto: "Texto", quiz: "Quiz" };

export function EADCursoEditor({ cursoId, onBack }: { cursoId: string; onBack: () => void }) {
  const qc = useQueryClient();
  const [novoModulo, setNovoModulo] = useState("");
  const [aulaEdit, setAulaEdit] = useState<any>(null);
  const [quizAula, setQuizAula] = useState<any>(null);

  const { data: curso } = useQuery({
    queryKey: ["ead-curso", cursoId],
    queryFn: async () => (await supabase.from("ead_cursos").select("*").eq("id", cursoId).maybeSingle()).data,
  });

  const { data: modulos } = useQuery({
    queryKey: ["ead-modulos", cursoId],
    queryFn: async () => (await supabase.from("ead_modulos").select("*, ead_aulas(*)").eq("curso_id", cursoId).order("ordem")).data ?? [],
  });

  const addModulo = useMutation({
    mutationFn: async () => {
      const ordem = modulos?.length ?? 0;
      const { error } = await supabase.from("ead_modulos").insert({ curso_id: cursoId, titulo: novoModulo, ordem });
      if (error) throw error;
    },
    onSuccess: () => { setNovoModulo(""); qc.invalidateQueries({ queryKey: ["ead-modulos", cursoId] }); },
  });

  const delModulo = useMutation({
    mutationFn: async (id: string) => { await supabase.from("ead_modulos").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-modulos", cursoId] }),
  });

  const saveAula = useMutation({
    mutationFn: async (a: any) => {
      const payload = { ...a };
      delete payload.ead_quiz_questoes;
      if (a.id) {
        const { error } = await supabase.from("ead_aulas").update(payload).eq("id", a.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("ead_aulas").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { setAulaEdit(null); qc.invalidateQueries({ queryKey: ["ead-modulos", cursoId] }); toast.success("Aula salva"); },
    onError: (e: any) => toast.error(e.message),
  });

  const delAula = useMutation({
    mutationFn: async (id: string) => { await supabase.from("ead_aulas").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-modulos", cursoId] }),
  });

  const handleVideoUpload = async (file: File) => {
    const path = `${cursoId}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("ead-videos").upload(path, file);
    if (error) { toast.error(error.message); return null; }
    return path;
  };

  const handleCapaUpload = async (file: File) => {
    const path = `${cursoId}/capa-${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("ead-capas").upload(path, file, { upsert: true });
    if (error) { toast.error(error.message); return; }
    const { data: u } = supabase.storage.from("ead-capas").getPublicUrl(path);
    await supabase.from("ead_cursos").update({ capa_url: u.publicUrl }).eq("id", cursoId);
    qc.invalidateQueries({ queryKey: ["ead-curso", cursoId] });
    toast.success("Capa atualizada");
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" />Voltar</Button>
        <h2 className="text-lg font-semibold">{curso?.titulo}</h2>
        <Badge variant="outline">{curso?.status}</Badge>
      </div>

      <Card>
        <CardContent className="p-4 flex items-center gap-4">
          {curso?.capa_url && <img src={curso.capa_url} className="h-20 w-32 object-cover rounded" />}
          <Label className="cursor-pointer">
            <span className="px-3 py-2 border rounded text-sm inline-flex items-center gap-2"><Upload className="h-3 w-3" />{curso?.capa_url ? "Trocar capa" : "Enviar capa"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleCapaUpload(e.target.files[0])} />
          </Label>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {modulos?.map((m: any, idx: number) => (
          <Card key={m.id}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base">Módulo {idx + 1}: {m.titulo}</CardTitle>
                <Button size="sm" variant="ghost" onClick={() => { if (confirm("Remover módulo?")) delModulo.mutate(m.id); }}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {m.ead_aulas?.sort((a: any, b: any) => a.ordem - b.ordem).map((a: any) => {
                const Icon = TIPO_ICON[a.tipo] ?? FileText;
                return (
                  <div key={a.id} className="flex items-center gap-2 border rounded p-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="flex-1 text-sm">{a.titulo}</span>
                    <Badge variant="outline" className="text-xs">{TIPO_LABEL[a.tipo]}</Badge>
                    <Badge variant="outline" className="text-xs">+{a.xp} XP</Badge>
                    {a.tipo === "quiz" && <Button size="sm" variant="ghost" onClick={() => setQuizAula(a)}>Quiz</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setAulaEdit(a)}>Editar</Button>
                    <Button size="sm" variant="ghost" onClick={() => { if (confirm("Remover aula?")) delAula.mutate(a.id); }}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                  </div>
                );
              })}
              <Button size="sm" variant="outline" onClick={() => setAulaEdit({ modulo_id: m.id, titulo: "", tipo: "video_url", xp: 10, ordem: m.ead_aulas?.length ?? 0 })}>
                <Plus className="h-3 w-3 mr-1" />Adicionar aula
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4 flex gap-2">
          <Input placeholder="Título do novo módulo" value={novoModulo} onChange={(e) => setNovoModulo(e.target.value)} />
          <Button disabled={!novoModulo} onClick={() => addModulo.mutate()}><Plus className="h-4 w-4 mr-1" />Módulo</Button>
        </CardContent>
      </Card>

      {/* Aula editor */}
      <Dialog open={!!aulaEdit} onOpenChange={(o) => !o && setAulaEdit(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{aulaEdit?.id ? "Editar aula" : "Nova aula"}</DialogTitle></DialogHeader>
          {aulaEdit && (
            <div className="space-y-3">
              <div><Label>Título</Label><Input value={aulaEdit.titulo} onChange={(e) => setAulaEdit({ ...aulaEdit, titulo: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tipo</Label>
                  <Select value={aulaEdit.tipo} onValueChange={(v) => setAulaEdit({ ...aulaEdit, tipo: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video_url">Vídeo (URL)</SelectItem>
                      <SelectItem value="video_upload">Vídeo (upload)</SelectItem>
                      <SelectItem value="texto">Texto rico</SelectItem>
                      <SelectItem value="quiz">Quiz</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>XP</Label><Input type="number" value={aulaEdit.xp} onChange={(e) => setAulaEdit({ ...aulaEdit, xp: +e.target.value })} /></div>
              </div>
              <div><Label>Duração (min)</Label><Input type="number" value={aulaEdit.duracao_min ?? 0} onChange={(e) => setAulaEdit({ ...aulaEdit, duracao_min: +e.target.value })} /></div>
              {aulaEdit.tipo === "video_url" && (
                <div><Label>URL do vídeo (YouTube/Vimeo)</Label><Input value={aulaEdit.video_url ?? ""} onChange={(e) => setAulaEdit({ ...aulaEdit, video_url: e.target.value })} placeholder="https://..." /></div>
              )}
              {aulaEdit.tipo === "video_upload" && (
                <div>
                  <Label>Arquivo de vídeo</Label>
                  <input type="file" accept="video/*" onChange={async (e) => {
                    const f = e.target.files?.[0]; if (!f) return;
                    const path = await handleVideoUpload(f);
                    if (path) setAulaEdit({ ...aulaEdit, storage_path: path });
                  }} />
                  {aulaEdit.storage_path && <p className="text-xs text-muted-foreground mt-1">{aulaEdit.storage_path}</p>}
                </div>
              )}
              {aulaEdit.tipo === "texto" && (
                <div><Label>Conteúdo (Markdown)</Label><Textarea rows={8} value={aulaEdit.conteudo_md ?? ""} onChange={(e) => setAulaEdit({ ...aulaEdit, conteudo_md: e.target.value })} /></div>
              )}
              <Button className="w-full" onClick={() => saveAula.mutate(aulaEdit)}>Salvar aula</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quiz editor */}
      {quizAula && <QuizEditor aula={quizAula} onClose={() => setQuizAula(null)} />}
    </div>
  );
}

function QuizEditor({ aula, onClose }: { aula: any; onClose: () => void }) {
  const qc = useQueryClient();
  const [novaQ, setNovaQ] = useState("");

  const { data: questoes } = useQuery({
    queryKey: ["ead-quiz", aula.id],
    queryFn: async () => (await supabase.from("ead_quiz_questoes").select("*, ead_quiz_opcoes(*)").eq("aula_id", aula.id).order("ordem")).data ?? [],
  });

  const addQ = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("ead_quiz_questoes").insert({ aula_id: aula.id, enunciado: novaQ, ordem: questoes?.length ?? 0 });
      if (error) throw error;
    },
    onSuccess: () => { setNovaQ(""); qc.invalidateQueries({ queryKey: ["ead-quiz", aula.id] }); },
  });

  const addOp = useMutation({
    mutationFn: async ({ qid, ordem }: any) => {
      await supabase.from("ead_quiz_opcoes").insert({ questao_id: qid, texto: "Nova opção", ordem });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-quiz", aula.id] }),
  });

  const upOp = useMutation({
    mutationFn: async ({ id, ...rest }: any) => { await supabase.from("ead_quiz_opcoes").update(rest).eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-quiz", aula.id] }),
  });

  const delQ = useMutation({
    mutationFn: async (id: string) => { await supabase.from("ead_quiz_questoes").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-quiz", aula.id] }),
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Quiz: {aula.titulo}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {questoes?.map((q: any, i: number) => (
            <Card key={q.id}>
              <CardContent className="p-3 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-medium text-sm">{i + 1}. {q.enunciado}</p>
                  <Button size="sm" variant="ghost" onClick={() => delQ.mutate(q.id)}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                </div>
                {q.ead_quiz_opcoes?.sort((a: any, b: any) => a.ordem - b.ordem).map((o: any) => (
                  <div key={o.id} className="flex items-center gap-2 pl-4">
                    <Checkbox checked={o.correta} onCheckedChange={(v) => upOp.mutate({ id: o.id, correta: !!v })} />
                    <Input value={o.texto} onChange={(e) => upOp.mutate({ id: o.id, texto: e.target.value })} className="text-sm" />
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => addOp.mutate({ qid: q.id, ordem: q.ead_quiz_opcoes?.length ?? 0 })}>
                  <Plus className="h-3 w-3 mr-1" />Opção
                </Button>
              </CardContent>
            </Card>
          ))}
          <div className="flex gap-2">
            <Input placeholder="Nova pergunta..." value={novaQ} onChange={(e) => setNovaQ(e.target.value)} />
            <Button disabled={!novaQ} onClick={() => addQ.mutate()}>Adicionar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}