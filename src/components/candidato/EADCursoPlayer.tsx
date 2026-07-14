import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Check, CheckCircle2, Circle, Play, FileText, HelpCircle, Award, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

function videoEmbed(url: string) {
  if (!url) return null;
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return url;
}

export function EADCursoPlayer({ cursoId, candidatoId, onBack }: { cursoId: string; candidatoId: string; onBack: () => void }) {
  const qc = useQueryClient();
  const [aulaAtivaId, setAulaAtivaId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [gerandoCert, setGerandoCert] = useState(false);

  const { data: curso } = useQuery({
    queryKey: ["aluno-curso", cursoId],
    queryFn: async () => (await supabase.from("ead_cursos").select("*, ead_modulos(*, ead_aulas(*))").eq("id", cursoId).maybeSingle()).data,
  });

  const { data: matricula } = useQuery({
    queryKey: ["aluno-matricula", cursoId, candidatoId],
    queryFn: async () => (await supabase.from("ead_matriculas").select("*, ead_certificados(*)").eq("curso_id", cursoId).eq("candidato_id", candidatoId).maybeSingle()).data,
  });

  const { data: progresso } = useQuery({
    queryKey: ["aluno-progresso", matricula?.id],
    queryFn: async () => (await supabase.from("ead_progresso_aulas").select("*").eq("matricula_id", matricula!.id)).data ?? [],
    enabled: !!matricula,
  });

  const aulasOrdenadas = useMemo(() => {
    if (!curso?.ead_modulos) return [];
    return curso.ead_modulos.sort((a: any, b: any) => a.ordem - b.ordem).flatMap((m: any) =>
      (m.ead_aulas ?? []).sort((x: any, y: any) => x.ordem - y.ordem).map((a: any) => ({ ...a, modulo: m.titulo }))
    );
  }, [curso]);

  const aulaAtiva = aulaAtivaId ? aulasOrdenadas.find((a: any) => a.id === aulaAtivaId) : aulasOrdenadas[0];
  const progressoMap = new Map((progresso ?? []).map((p: any) => [p.aula_id, p]));

  useEffect(() => {
    if (!aulaAtiva || aulaAtiva.tipo !== "video_upload" || !aulaAtiva.storage_path) { setVideoUrl(null); return; }
    supabase.storage.from("ead-videos").createSignedUrl(aulaAtiva.storage_path, 3600).then(({ data }) => {
      setVideoUrl(data?.signedUrl ?? null);
    });
  }, [aulaAtiva]);

  const marcarConcluida = useMutation({
    mutationFn: async ({ aulaId, nota }: { aulaId: string; nota?: number }) => {
      if (!matricula) throw new Error("Sem matrícula");
      const existing = progressoMap.get(aulaId);
      if (existing) {
        if (existing.concluida) return;
        await supabase.from("ead_progresso_aulas").update({ concluida: true, concluida_em: new Date().toISOString(), nota_quiz: nota ?? null }).eq("id", existing.id);
      } else {
        await supabase.from("ead_progresso_aulas").insert({ matricula_id: matricula.id, aula_id: aulaId, concluida: true, concluida_em: new Date().toISOString(), nota_quiz: nota ?? null });
      }
    },
    onSuccess: () => {
      toast.success("Aula concluída! +XP");
      qc.invalidateQueries({ queryKey: ["aluno-progresso"] });
      qc.invalidateQueries({ queryKey: ["aluno-matricula"] });
      qc.invalidateQueries({ queryKey: ["ead-xp"] });
      qc.invalidateQueries({ queryKey: ["ead-conquistas-cand"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const baixarCertificado = async () => {
    if (!matricula?.id) return;
    setGerandoCert(true);
    try {
      const { data, error } = await supabase.functions.invoke("gerar-certificado-ead", {
        body: { matricula_id: matricula.id },
      });
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
      else throw new Error("Sem URL");
    } catch (e: any) {
      toast.error(e.message ?? "Falha ao gerar certificado");
    } finally {
      setGerandoCert(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" />Voltar</Button>
        <h2 className="text-lg font-semibold flex-1">{curso?.titulo}</h2>
        {matricula && <Badge variant="outline">{Math.round(Number(matricula.progresso_pct))}%</Badge>}
      </div>
      {matricula && <Progress value={Number(matricula.progresso_pct)} className="h-2" />}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          {aulaAtiva ? (
            <AulaViewer aula={aulaAtiva} videoUrl={videoUrl} concluida={progressoMap.get(aulaAtiva.id)?.concluida ?? false}
              onConcluir={(nota) => marcarConcluida.mutate({ aulaId: aulaAtiva.id, nota })} />
          ) : <Card><CardContent className="p-12 text-center text-muted-foreground">Curso sem aulas</CardContent></Card>}

          {matricula?.ead_certificados && (
            <Card className="mt-4 border-accent bg-accent/5">
              <CardContent className="p-4 flex items-center gap-3">
                <Award className="h-8 w-8 text-accent" />
                <div className="flex-1">
                  <p className="font-semibold">Certificado emitido!</p>
                  <p className="text-xs text-muted-foreground">Código: {(matricula.ead_certificados as any).codigo}</p>
                </div>
                <Button size="sm" variant="outline" onClick={baixarCertificado} disabled={gerandoCert}>
                  {gerandoCert ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Download className="h-3 w-3 mr-1" />}
                  Baixar PDF
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="lg:max-h-[600px] lg:overflow-y-auto">
          <CardHeader className="sticky top-0 bg-card border-b"><CardTitle className="text-sm">Conteúdo</CardTitle></CardHeader>
          <CardContent className="p-2 space-y-3">
            {curso?.ead_modulos?.sort((a: any, b: any) => a.ordem - b.ordem).map((m: any) => (
              <div key={m.id}>
                <p className="text-xs font-semibold text-muted-foreground uppercase px-2 py-1">{m.titulo}</p>
                {(m.ead_aulas ?? []).sort((a: any, b: any) => a.ordem - b.ordem).map((a: any) => {
                  const isAtual = aulaAtiva?.id === a.id;
                  const concluida = progressoMap.get(a.id)?.concluida;
                  return (
                    <button key={a.id} onClick={() => setAulaAtivaId(a.id)}
                      className={`w-full flex items-center gap-2 p-2 rounded text-left text-sm transition-colors ${isAtual ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
                      {concluida ? <CheckCircle2 className="h-4 w-4 text-accent shrink-0" /> : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
                      <span className="flex-1">{a.titulo}</span>
                      <span className="text-xs text-muted-foreground">+{a.xp}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AulaViewer({ aula, videoUrl, concluida, onConcluir }: { aula: any; videoUrl: string | null; concluida: boolean; onConcluir: (nota?: number) => void }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div><p className="text-xs text-muted-foreground">{aula.modulo}</p><CardTitle className="text-base">{aula.titulo}</CardTitle></div>
          {concluida && <Badge className="bg-accent text-accent-foreground"><Check className="h-3 w-3 mr-1" />Concluída</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {aula.tipo === "video_url" && aula.video_url && (
          <div className="aspect-video bg-black rounded overflow-hidden">
            <iframe src={videoEmbed(aula.video_url) ?? ""} className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen />
          </div>
        )}
        {aula.tipo === "video_upload" && videoUrl && (
          <video src={videoUrl} controls className="w-full rounded aspect-video bg-black" />
        )}
        {aula.tipo === "texto" && (
          <div className="prose prose-sm max-w-none whitespace-pre-wrap">{aula.conteudo_md}</div>
        )}
        {aula.tipo === "quiz" && <QuizPlayer aula={aula} onConcluir={onConcluir} concluida={concluida} />}

        {aula.tipo !== "quiz" && !concluida && (
          <Button onClick={() => onConcluir()} className="w-full"><Check className="h-4 w-4 mr-2" />Marcar como concluída</Button>
        )}
      </CardContent>
    </Card>
  );
}

function QuizPlayer({ aula, onConcluir, concluida }: { aula: any; onConcluir: (nota: number) => void; concluida: boolean }) {
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<{ nota: number; total: number } | null>(null);

  const { data: questoes } = useQuery({
    queryKey: ["quiz-questoes", aula.id],
    queryFn: async () => (await supabase.from("ead_quiz_questoes").select("*, vw_ead_quiz_opcoes_aluno(id, texto, ordem)").eq("aula_id", aula.id).order("ordem")).data ?? [],
  });

  const submit = async () => {
    if (!questoes) return;
    const { data, error } = await (supabase as any).rpc("submeter_quiz_ead", { _aula_id: aula.id, _respostas: respostas });
    if (error || !data?.[0]) { toast.error("Erro ao enviar respostas"); return; }
    const { nota, acertos, total } = data[0] as any;
    setResultado({ nota, total });
    if (nota >= 70) onConcluir(nota);
    else toast.error(`Você acertou ${acertos}/${total}. Precisa de 70% para concluir.`);
  };

  return (
    <div className="space-y-4">
      {questoes?.map((q: any, i: number) => (
        <div key={q.id} className="border rounded p-3">
          <p className="font-medium text-sm mb-2">{i + 1}. {q.enunciado}</p>
          <div className="space-y-1">
            {(q.vw_ead_quiz_opcoes_aluno ?? []).sort((a: any, b: any) => a.ordem - b.ordem).map((o: any) => (
              <label key={o.id} className={`flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-muted ${respostas[q.id] === o.id ? "bg-primary/10" : ""}`}>
                <input type="radio" name={q.id} checked={respostas[q.id] === o.id} onChange={() => setRespostas({ ...respostas, [q.id]: o.id })} disabled={concluida} />
                <span className="text-sm">{o.texto}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      {resultado && <p className={`text-center font-semibold ${resultado.nota >= 70 ? "text-accent" : "text-destructive"}`}>Nota: {resultado.nota}%</p>}
      {!concluida && questoes?.length && (
        <Button className="w-full" onClick={submit} disabled={Object.keys(respostas).length < questoes.length}>Enviar respostas</Button>
      )}
    </div>
  );
}