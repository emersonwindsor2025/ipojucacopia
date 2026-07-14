import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, BookOpen, Users, Award, GraduationCap, TrendingUp, Edit3, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EADCursoEditor } from "./EADCursoEditor";
import { EADMetricas } from "./EADMetricas";

const STATUS_BADGE: Record<string, string> = {
  rascunho: "bg-muted text-muted-foreground",
  publicado: "bg-accent/20 text-accent",
  arquivado: "bg-destructive/10 text-destructive",
};

export function SecretariaEAD() {
  const qc = useQueryClient();
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ titulo: "", descricao: "", nivel: "basico", carga_horaria_min: 60, area_id: null, status: "rascunho" });

  const { data: areas } = useQuery({
    queryKey: ["areas-ead"],
    queryFn: async () => (await supabase.from("areas_atuacao").select("id,nome").order("nome")).data ?? [],
  });

  const { data: cursos } = useQuery({
    queryKey: ["ead-cursos-secretaria"],
    queryFn: async () => (await supabase.from("ead_cursos").select("*, area:areas_atuacao(nome)").order("criado_em", { ascending: false })).data ?? [],
  });

  const { data: stats } = useQuery({
    queryKey: ["ead-stats"],
    queryFn: async () => {
      const [matriculas, conclusoes, alunos, certificados] = await Promise.all([
        supabase.from("ead_matriculas").select("id", { count: "exact", head: true }),
        supabase.from("ead_matriculas").select("id", { count: "exact", head: true }).eq("status", "concluido"),
        supabase.from("ead_matriculas").select("candidato_id"),
        supabase.from("ead_certificados").select("id", { count: "exact", head: true }),
      ]);
      const unique = new Set((alunos.data ?? []).map((m: any) => m.candidato_id)).size;
      return {
        matriculas: matriculas.count ?? 0,
        conclusoes: conclusoes.count ?? 0,
        alunos: unique,
        certificados: certificados.count ?? 0,
      };
    },
  });

  const { data: ranking } = useQuery({
    queryKey: ["ead-progresso-ranking"],
    queryFn: async () => {
      const { data: cursosR } = await supabase
        .from("ead_cursos")
        .select("id, titulo, ead_matriculas(id, status)")
        .eq("status", "publicado");
      return (cursosR ?? []).map((c: any) => ({
        id: c.id,
        titulo: c.titulo,
        matriculas: c.ead_matriculas?.length ?? 0,
        conclusoes: c.ead_matriculas?.filter((m: any) => m.status === "concluido").length ?? 0,
      })).sort((a, b) => b.matriculas - a.matriculas).slice(0, 10);
    },
  });

  const criar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("ead_cursos").insert(form);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Curso criado");
      setNovo(false);
      setForm({ titulo: "", descricao: "", nivel: "basico", carga_horaria_min: 60, area_id: null, status: "rascunho" });
      qc.invalidateQueries({ queryKey: ["ead-cursos-secretaria"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const togglePublicar = useMutation({
    mutationFn: async (curso: any) => {
      const novoStatus = curso.status === "publicado" ? "rascunho" : "publicado";
      const { error } = await supabase.from("ead_cursos").update({ status: novoStatus }).eq("id", curso.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ead-cursos-secretaria"] });
      toast.success("Status alterado");
    },
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ead_cursos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ead-cursos-secretaria"] });
      toast.success("Curso removido");
    },
  });

  if (editando) {
    return <EADCursoEditor cursoId={editando} onBack={() => setEditando(null)} />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: BookOpen, label: "Cursos", value: cursos?.length ?? 0, color: "text-primary" },
          { icon: Users, label: "Alunos únicos", value: stats?.alunos ?? 0, color: "text-secondary" },
          { icon: GraduationCap, label: "Conclusões", value: stats?.conclusoes ?? 0, color: "text-accent" },
          { icon: Award, label: "Certificados", value: stats?.certificados ?? 0, color: "text-primary" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`h-8 w-8 ${s.color}`} />
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="cursos">
        <TabsList>
          <TabsTrigger value="cursos">Cursos</TabsTrigger>
          <TabsTrigger value="acompanhamento">Acompanhamento</TabsTrigger>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
        </TabsList>

        <TabsContent value="cursos" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={novo} onOpenChange={setNovo}>
              <DialogTrigger asChild>
                <Button><Plus className="h-4 w-4 mr-2" />Novo curso</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Novo curso</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Título</Label><Input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></div>
                  <div><Label>Descrição</Label><Textarea value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Nível</Label>
                      <Select value={form.nivel} onValueChange={(v) => setForm({ ...form, nivel: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="basico">Básico</SelectItem>
                          <SelectItem value="intermediario">Intermediário</SelectItem>
                          <SelectItem value="avancado">Avançado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Carga horária (min)</Label><Input type="number" value={form.carga_horaria_min} onChange={(e) => setForm({ ...form, carga_horaria_min: +e.target.value })} /></div>
                  </div>
                  <div>
                    <Label>Área de atuação</Label>
                    <Select value={form.area_id ?? ""} onValueChange={(v) => setForm({ ...form, area_id: v || null })}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {areas?.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" disabled={!form.titulo || criar.isPending} onClick={() => criar.mutate()}>Criar</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {cursos?.map((c: any) => (
              <Card key={c.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{c.titulo}</CardTitle>
                    <Badge className={STATUS_BADGE[c.status]}>{c.status}</Badge>
                  </div>
                  {c.area?.nome && <p className="text-xs text-muted-foreground">{c.area.nome}</p>}
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2 flex-wrap text-xs">
                    <Badge variant="outline">{c.nivel}</Badge>
                    <Badge variant="outline">{c.carga_horaria_min} min</Badge>
                  </div>
                  {c.descricao && <p className="text-sm text-muted-foreground line-clamp-2">{c.descricao}</p>}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditando(c.id)}>
                      <Edit3 className="h-3 w-3 mr-1" />Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => togglePublicar.mutate(c)}>
                      {c.status === "publicado" ? "Despublicar" : "Publicar"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { if (confirm("Remover?")) excluir.mutate(c.id); }}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {!cursos?.length && <Card className="col-span-full"><CardContent className="p-12 text-center text-muted-foreground">Nenhum curso ainda</CardContent></Card>}
          </div>
        </TabsContent>

        <TabsContent value="acompanhamento">
          <Card>
            <CardHeader><CardTitle>Top cursos por matrículas</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {ranking?.map((r) => (
                  <div key={r.id} className="flex items-center justify-between border-b py-2 last:border-0">
                    <span className="text-sm">{r.titulo}</span>
                    <div className="flex gap-4 text-xs">
                      <span><Users className="h-3 w-3 inline mr-1" />{r.matriculas}</span>
                      <span className="text-accent"><GraduationCap className="h-3 w-3 inline mr-1" />{r.conclusoes}</span>
                      <span className="text-muted-foreground">{r.matriculas ? Math.round((r.conclusoes / r.matriculas) * 100) : 0}%</span>
                    </div>
                  </div>
                ))}
                {!ranking?.length && <p className="text-sm text-muted-foreground text-center py-8">Sem dados</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metricas">
          <EADMetricas />
        </TabsContent>
      </Tabs>
    </div>
  );
}