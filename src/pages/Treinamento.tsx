import { useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Joyride, type Step } from "react-joyride";
const JoyrideAny = Joyride as any;
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, PlayCircle, Sparkles, HelpCircle, ArrowLeft, CheckCircle2, Download } from "lucide-react";
import { trilhas, faqsPorPerfil, tourPorPerfil, type PerfilTreinamento } from "@/data/treinamento";

export default function Treinamento() {
  const { user, role, loading } = useAuth();
  const [runTour, setRunTour] = useState(false);
  const [completos, setCompletos] = useState<Record<string, boolean>>({});

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const perfil: PerfilTreinamento = (role === "admin" ? "admin" : role) as PerfilTreinamento;
  const trilha = trilhas[perfil] ?? trilhas.candidato;
  const faqs = faqsPorPerfil[perfil] ?? faqsPorPerfil.candidato;
  const tourSteps: Step[] = tourPorPerfil[perfil] ?? tourPorPerfil.candidato;

  const dashboardHref =
    perfil === "admin" ? "/admin"
    : perfil === "secretaria" ? "/secretaria"
    : perfil === "empresa" ? "/empresa"
    : "/candidato";

  const toggleModulo = (id: string) =>
    setCompletos((p) => ({ ...p, [id]: !p[id] }));

  const progresso = Math.round(
    (Object.values(completos).filter(Boolean).length / trilha.modulos.length) * 100
  );

  return (
    <div className="min-h-screen bg-background">
      <JoyrideAny
        steps={tourSteps}
        run={runTour}
        continuous
        showSkipButton
        showProgress
        callback={(d) => {
          if (["finished", "skipped"].includes(d.status)) setRunTour(false);
        }}
        styles={{ options: { primaryColor: "#1A5276", zIndex: 10000 } }}
        locale={{ back: "Voltar", close: "Fechar", last: "Concluir", next: "Próximo", skip: "Pular" }}
      />

      <header className="border-b bg-card">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to={dashboardHref}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Link>
            </Button>
            <div>
              <h1 className="text-xl font-semibold">Central de Treinamento</h1>
              <p className="text-sm text-muted-foreground">Perfil: <Badge variant="secondary">{trilha.tituloPerfil}</Badge></p>
            </div>
          </div>
          <Button onClick={() => setRunTour(true)} className="gap-2">
            <Sparkles className="h-4 w-4" /> Iniciar tour guiado
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="trilha" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="trilha" className="gap-1"><BookOpen className="h-4 w-4" /> Trilha</TabsTrigger>
            <TabsTrigger value="tour" className="gap-1"><Sparkles className="h-4 w-4" /> Tour</TabsTrigger>
            <TabsTrigger value="faq" className="gap-1"><HelpCircle className="h-4 w-4" /> FAQ</TabsTrigger>
          </TabsList>

          <TabsContent value="trilha" className="mt-6 space-y-4">
            <Card>
              <CardContent className="p-0 overflow-hidden rounded-t-lg">
                <video
                  src="/hub-treinamento.mp4"
                  controls
                  preload="metadata"
                  poster=""
                  className="w-full aspect-video bg-muted"
                >
                  Seu navegador não suporta vídeo HTML5.
                </video>
                <div className="flex justify-end border-t bg-card px-4 py-2">
                  <Button asChild size="sm" variant="outline" className="gap-2">
                    <a href="/hub-treinamento.mp4" download="hub-treinamento.mp4">
                      <Download className="h-4 w-4" /> Baixar vídeo
                    </a>
                  </Button>
                </div>
              </CardContent>
              <CardHeader>
                <CardTitle>{trilha.titulo}</CardTitle>
                <CardDescription>
                  {trilha.descricao} Comece pelo vídeo institucional acima para conhecer a plataforma.
                </CardDescription>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary transition-all" style={{ width: `${progresso}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{progresso}% concluído</p>
              </CardHeader>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              {trilha.modulos.map((m, i) => (
                <Card key={m.id} className={completos[m.id] ? "border-primary/50" : ""}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="mb-1">Módulo {i + 1}</Badge>
                        <CardTitle className="text-base">{m.titulo}</CardTitle>
                      </div>
                      <PlayCircle className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <CardDescription>{m.duracao} · {m.descricao}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <video
                      src={`/modulos/${m.id}.mp4`}
                      controls
                      preload="metadata"
                      className="aspect-video w-full rounded-md bg-muted"
                    >
                      Seu navegador não suporta vídeo HTML5.
                    </video>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                      {m.topicos.map((t) => <li key={t}>{t}</li>)}
                    </ul>
                    <Button
                      size="sm"
                      variant={completos[m.id] ? "secondary" : "default"}
                      onClick={() => toggleModulo(m.id)}
                      className="gap-1"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {completos[m.id] ? "Concluído" : "Marcar como concluído"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="tour" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Tour guiado interativo</CardTitle>
                <CardDescription>
                  Acompanhe um passo a passo destacando as principais áreas do seu painel.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Para o tour funcionar, abra primeiro seu painel ({dashboardHref}) e clique em "Iniciar tour guiado" no topo desta página.
                </p>
                <Button onClick={() => setRunTour(true)} className="gap-2">
                  <Sparkles className="h-4 w-4" /> Iniciar agora
                </Button>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {tourSteps.map((s, i) => (
                    <li key={i}>{typeof s.content === "string" ? s.content : `Passo ${i + 1}`}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="faq" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Perguntas frequentes</CardTitle>
                <CardDescription>Dúvidas comuns do perfil {trilha.tituloPerfil}.</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible>
                  {faqs.map((f, i) => (
                    <AccordionItem key={i} value={`item-${i}`}>
                      <AccordionTrigger className="text-left">{f.pergunta}</AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">{f.resposta}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}