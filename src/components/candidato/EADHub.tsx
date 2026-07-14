import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BookOpen, Sparkles, Trophy, Award, Play, GraduationCap, Crown, Medal, Bell, Target } from "lucide-react";
import { toast } from "sonner";
import { EADCursoPlayer } from "./EADCursoPlayer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function nivelDe(xp: number) {
  if (xp >= 5000) return { nome: "Platina", cor: "text-purple-500", proximo: null };
  if (xp >= 2000) return { nome: "Ouro", cor: "text-yellow-500", proximo: 5000 };
  if (xp >= 500) return { nome: "Prata", cor: "text-slate-400", proximo: 2000 };
  return { nome: "Bronze", cor: "text-orange-700", proximo: 500 };
}

export function EADHub({ perfil, candidatoAreas }: { perfil: any; candidatoAreas: string[] }) {
  const qc = useQueryClient();
  const [cursoAtivo, setCursoAtivo] = useState<string | null>(null);

  const { data: cursos } = useQuery({
    queryKey: ["ead-cursos-aluno"],
    queryFn: async () => (await supabase.from("ead_cursos").select("*, area:areas_atuacao(id,nome), ead_modulos(id, ead_aulas(id))").eq("status", "publicado")).data ?? [],
  });

  const { data: matriculas } = useQuery({
    queryKey: ["ead-minhas-matriculas", perfil?.id],
    queryFn: async () => (await supabase.from("ead_matriculas").select("*, ead_cursos(*)").eq("candidato_id", perfil.id)).data ?? [],
    enabled: !!perfil,
  });

  const { data: xpEventos } = useQuery({
    queryKey: ["ead-xp", perfil?.id],
    queryFn: async () => (await supabase.from("ead_xp_eventos").select("xp").eq("candidato_id", perfil.id)).data ?? [],
    enabled: !!perfil,
  });
  const xpTotal = xpEventos?.reduce((s, e) => s + e.xp, 0) ?? 0;
  const nivel = nivelDe(xpTotal);

  const { data: conquistas } = useQuery({
    queryKey: ["ead-conquistas-cand", perfil?.id],
    queryFn: async () => {
      const [todas, minhas] = await Promise.all([
        supabase.from("ead_conquistas").select("*"),
        supabase.from("ead_conquistas_candidato").select("conquista_id, conquistada_em").eq("candidato_id", perfil.id),
      ]);
      const minhasIds = new Set((minhas.data ?? []).map((m: any) => m.conquista_id));
      return (todas.data ?? []).map((c: any) => ({ ...c, conquistada: minhasIds.has(c.id) }));
    },
    enabled: !!perfil,
  });

  const { data: ranking } = useQuery({
    queryKey: ["ead-ranking"],
    queryFn: async () => (await (supabase as any).from("vw_ead_ranking").select("*").limit(20)).data ?? [],
  });

  const { data: optin } = useQuery({
    queryKey: ["ead-optin", perfil?.id],
    queryFn: async () => (await supabase.from("ead_ranking_optin").select("optin").eq("candidato_id", perfil.id).maybeSingle()).data,
    enabled: !!perfil,
  });

  const { data: notificacoes } = useQuery({
    queryKey: ["ead-notificacoes", perfil?.id],
    queryFn: async () => (await (supabase as any).from("ead_notificacoes").select("*").eq("candidato_id", perfil.id).order("criada_em", { ascending: false }).limit(20)).data ?? [],
    enabled: !!perfil,
  });

  const { data: gapRecs } = useQuery({
    queryKey: ["ead-gap-recs", perfil?.id],
    queryFn: async () => {
      const { data } = await (supabase as any).rpc("ead_recomendados_por_gap", { p_candidato_id: perfil.id });
      return data ?? [];
    },
    enabled: !!perfil,
  });

  const marcarLidas = useMutation({
    mutationFn: async () => {
      await (supabase as any).from("ead_notificacoes").update({ lida: true }).eq("candidato_id", perfil.id).eq("lida", false);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ead-notificacoes"] }),
  });

  const setOptin = useMutation({
    mutationFn: async (v: boolean) => {
      await supabase.from("ead_ranking_optin").upsert({ candidato_id: perfil.id, optin: v, atualizado_em: new Date().toISOString() });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ead-optin"] }); qc.invalidateQueries({ queryKey: ["ead-ranking"] }); },
  });

  const matricular = useMutation({
    mutationFn: async (cursoId: string) => {
      const { error } = await supabase.from("ead_matriculas").insert({ candidato_id: perfil.id, curso_id: cursoId });
      if (error) throw error;
    },
    onSuccess: (_, cursoId) => {
      toast.success("Matrícula realizada!");
      qc.invalidateQueries({ queryKey: ["ead-minhas-matriculas"] });
      setCursoAtivo(cursoId);
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (cursoAtivo) {
    return <EADCursoPlayer cursoId={cursoAtivo} candidatoId={perfil.id} onBack={() => { setCursoAtivo(null); qc.invalidateQueries({ queryKey: ["ead-minhas-matriculas"] }); qc.invalidateQueries({ queryKey: ["ead-xp"] }); }} />;
  }

  const matriculaIds = new Set(matriculas?.map((m: any) => m.curso_id) ?? []);

  // Recomendados: cursos da área de interesse do candidato (e não matriculados)
  const recomendados = cursos?.filter((c: any) =>
    !matriculaIds.has(c.id) && (candidatoAreas.includes(c.area_id) || candidatoAreas.length === 0)
  ).slice(0, 6) ?? [];

  const naoMatriculados = cursos?.filter((c: any) => !matriculaIds.has(c.id)) ?? [];
  const conquistadasN = conquistas?.filter((c) => c.conquistada).length ?? 0;
  const naoLidas = (notificacoes ?? []).filter((n: any) => !n.lida).length;

  return (
    <div className="space-y-4">
      {/* Header gamificação */}
      <Card className="bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 border-primary/20">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={`flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-md`}>
                <Crown className={`h-7 w-7 ${nivel.cor}`} />
              </div>
              <div>
                <p className="text-xs uppercase font-semibold text-muted-foreground">Nível atual</p>
                <p className="text-xl font-bold">{nivel.nome}</p>
                <p className="text-xs text-muted-foreground">{xpTotal} XP {nivel.proximo && `• ${nivel.proximo - xpTotal} para próximo nível`}</p>
              </div>
            </div>
            <div className="flex gap-6 text-center items-center">
              <div><p className="text-2xl font-bold text-secondary">{matriculas?.filter((m: any) => m.status === "concluido").length ?? 0}</p><p className="text-xs text-muted-foreground">Concluídos</p></div>
              <div><p className="text-2xl font-bold text-accent">{matriculas?.filter((m: any) => m.status === "em_andamento").length ?? 0}</p><p className="text-xs text-muted-foreground">Em curso</p></div>
              <div><p className="text-2xl font-bold text-primary">{conquistadasN}</p><p className="text-xs text-muted-foreground">Conquistas</p></div>
              <Popover onOpenChange={(o) => { if (o && naoLidas) marcarLidas.mutate(); }}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {naoLidas > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center px-1">
                        {naoLidas}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="p-3 border-b font-semibold text-sm">Notificações</div>
                  <div className="max-h-80 overflow-y-auto">
                    {notificacoes?.length ? notificacoes.map((n: any) => (
                      <button key={n.id} onClick={() => n.curso_id && setCursoAtivo(n.curso_id)}
                        className={`w-full text-left p-3 border-b hover:bg-muted ${!n.lida ? "bg-primary/5" : ""}`}>
                        <p className="text-sm font-medium">{n.titulo}</p>
                        {n.mensagem && <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{n.mensagem}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.criada_em).toLocaleDateString("pt-BR")}</p>
                      </button>
                    )) : <p className="p-6 text-center text-sm text-muted-foreground">Sem notificações</p>}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          {nivel.proximo && (
            <Progress value={(xpTotal / nivel.proximo) * 100} className="mt-3 h-2" />
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="meus">
        <TabsList className="w-full grid grid-cols-4">
          <TabsTrigger value="meus"><BookOpen className="h-4 w-4 mr-1" />Meus</TabsTrigger>
          <TabsTrigger value="catalogo"><Sparkles className="h-4 w-4 mr-1" />Catálogo</TabsTrigger>
          <TabsTrigger value="conquistas"><Award className="h-4 w-4 mr-1" />Conquistas</TabsTrigger>
          <TabsTrigger value="ranking"><Trophy className="h-4 w-4 mr-1" />Ranking</TabsTrigger>
        </TabsList>

        <TabsContent value="meus" className="space-y-3 mt-4">
          {matriculas?.length ? matriculas.map((m: any) => {
            const aulas = m.ead_cursos?.id ? cursos?.find((c: any) => c.id === m.ead_cursos.id)?.ead_modulos?.flatMap((mo: any) => mo.ead_aulas) ?? [] : [];
            return (
              <Card key={m.id} className="hover:shadow-md cursor-pointer" onClick={() => setCursoAtivo(m.curso_id)}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold">{m.ead_cursos?.titulo}</p>
                        {m.status === "concluido" && <Badge className="bg-accent text-accent-foreground"><GraduationCap className="h-3 w-3 mr-1" />Concluído</Badge>}
                      </div>
                      <Progress value={Number(m.progresso_pct)} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">{Math.round(Number(m.progresso_pct))}% • {aulas.length} aulas</p>
                    </div>
                    <Button size="sm" variant="ghost"><Play className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          }) : (
            <Card><CardContent className="p-12 text-center text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p>Você ainda não está matriculado em nenhum curso</p>
            </CardContent></Card>
          )}
        </TabsContent>

        <TabsContent value="catalogo" className="space-y-4 mt-4">
          {gapRecs && gapRecs.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-accent" />
                <h3 className="font-semibold text-sm">Feche o gap para vagas abertas</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {gapRecs.map((c: any) => (
                  <Card key={c.curso_id} className="hover:shadow-md transition-shadow overflow-hidden border-accent/40">
                    {c.capa_url ? (
                      <img src={c.capa_url} alt={c.titulo} className="h-28 w-full object-cover" />
                    ) : (
                      <div className="h-28 w-full bg-gradient-to-br from-accent/20 to-secondary/20 flex items-center justify-center">
                        <Target className="h-8 w-8 text-accent/50" />
                      </div>
                    )}
                    <CardContent className="p-3 space-y-2">
                      <p className="font-semibold text-sm line-clamp-1">{c.titulo}</p>
                      {c.area_nome && <p className="text-xs text-muted-foreground">{c.area_nome}</p>}
                      <div className="flex gap-1 flex-wrap">
                        {(c.skills_cobertas ?? []).slice(0, 3).map((s: string) => (
                          <Badge key={s} variant="outline" className="text-[10px] border-accent/40 text-accent">{s}</Badge>
                        ))}
                      </div>
                      <Button size="sm" className="w-full" onClick={() => matricular.mutate(c.curso_id)}>Matricular-se</Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
          {recomendados.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-secondary" />
                <h3 className="font-semibold text-sm">Recomendados para você</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {recomendados.map((c: any) => <CursoCard key={c.id} curso={c} onMatricular={() => matricular.mutate(c.id)} />)}
              </div>
            </div>
          )}
          <div>
            <h3 className="font-semibold text-sm mb-2">Todos os cursos</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {naoMatriculados.map((c: any) => <CursoCard key={c.id} curso={c} onMatricular={() => matricular.mutate(c.id)} />)}
              {!naoMatriculados.length && <Card className="col-span-full"><CardContent className="p-8 text-center text-muted-foreground">Nada por aqui</CardContent></Card>}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="conquistas" className="mt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {conquistas?.map((c) => (
              <Card key={c.id} className={c.conquistada ? "border-accent bg-accent/5" : "opacity-60"}>
                <CardContent className="p-4 text-center">
                  <Medal className={`h-10 w-10 mx-auto mb-2 ${c.conquistada ? "text-accent" : "text-muted-foreground"}`} />
                  <p className="font-semibold text-sm">{c.nome}</p>
                  <p className="text-xs text-muted-foreground mt-1">{c.descricao}</p>
                  {c.xp_bonus > 0 && <Badge variant="outline" className="mt-2 text-xs">+{c.xp_bonus} XP</Badge>}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="ranking" className="mt-4 space-y-3">
          <Card className="bg-muted/30">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <Label className="font-semibold">Aparecer no ranking público</Label>
                <p className="text-xs text-muted-foreground">Seu nome e XP serão visíveis para outros alunos</p>
              </div>
              <Switch checked={optin?.optin ?? false} onCheckedChange={(v) => setOptin.mutate(v)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Trophy className="h-5 w-5 text-secondary" />Top 20 alunos</CardTitle></CardHeader>
            <CardContent>
              {ranking?.length ? (
                <div className="space-y-1">
                  {ranking.map((r: any, i: number) => (
                    <div key={r.candidato_id} className={`flex items-center gap-3 p-2 rounded ${i < 3 ? "bg-secondary/5" : ""}`}>
                      <span className={`w-8 text-center font-bold ${i === 0 ? "text-yellow-500" : i === 1 ? "text-slate-400" : i === 2 ? "text-orange-700" : "text-muted-foreground"}`}>{i + 1}º</span>
                      <span className="flex-1 text-sm">{r.nome || "Aluno"}</span>
                      <Badge variant="outline">{r.cursos_concluidos} cursos</Badge>
                      <span className="font-bold text-secondary">{r.xp_total} XP</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground text-center py-6">Ainda não há ninguém no ranking. Seja o primeiro!</p>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CursoCard({ curso, onMatricular }: { curso: any; onMatricular: () => void }) {
  const totalAulas = curso.ead_modulos?.reduce((s: number, m: any) => s + (m.ead_aulas?.length ?? 0), 0) ?? 0;
  return (
    <Card className="hover:shadow-md transition-shadow overflow-hidden">
      {curso.capa_url ? (
        <img src={curso.capa_url} alt={curso.titulo} className="h-32 w-full object-cover" />
      ) : (
        <div className="h-32 w-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
          <BookOpen className="h-10 w-10 text-primary/40" />
        </div>
      )}
      <CardContent className="p-3 space-y-2">
        <p className="font-semibold text-sm line-clamp-1">{curso.titulo}</p>
        {curso.area?.nome && <p className="text-xs text-muted-foreground">{curso.area.nome}</p>}
        <div className="flex gap-1 flex-wrap text-xs">
          <Badge variant="outline">{curso.nivel}</Badge>
          <Badge variant="outline">{totalAulas} aulas</Badge>
          <Badge variant="outline">{curso.carga_horaria_min}min</Badge>
        </div>
        <Button size="sm" className="w-full" onClick={onMatricular}>Matricular-se</Button>
      </CardContent>
    </Card>
  );
}