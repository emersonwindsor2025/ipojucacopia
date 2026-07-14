import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Plus, Building2, Briefcase, Users, History, Send, Trophy, XCircle, MapPin, UserCircle, TrendingUp, Lightbulb, Leaf, Handshake, FileText, GraduationCap, MessageSquare } from "lucide-react";
import { CBOBadge } from "@/components/CBOCombobox";
import { toast } from "sonner";
import { NovaVagaDialog } from "@/components/empresa/NovaVagaDialog";
import { CadastroEmpresaForm } from "@/components/empresa/CadastroEmpresaForm";
import { VagaPerfilamentoPanel } from "@/components/secretaria/VagaPerfilamentoPanel";
import { EditarEmpresaForm } from "@/components/empresa/EditarEmpresaForm";
import { EditarLocalizacao } from "@/components/empresa/modulos/EditarLocalizacao";
import { EditarResponsavel } from "@/components/empresa/modulos/EditarResponsavel";
import { EditarPessoas } from "@/components/empresa/modulos/EditarPessoas";
import { EditarEconomico } from "@/components/empresa/modulos/EditarEconomico";
import { EditarInovacao } from "@/components/empresa/modulos/EditarInovacao";
import { EditarESG } from "@/components/empresa/modulos/EditarESG";
import { EditarRelacionamento } from "@/components/empresa/modulos/EditarRelacionamento";
import { EditarCNAE } from "@/components/empresa/modulos/EditarCNAE";
import { EmpresaProgramas } from "@/components/empresa/EmpresaProgramas";
import { PrimeiroAcessoWizard } from "@/components/empresa/PrimeiroAcessoWizard";
import { InteracoesEmpresaPanel } from "@/components/empresa/InteracoesEmpresaPanel";

export default function EmpresaDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [vagaDialogOpen, setVagaDialogOpen] = useState(false);
  const [dossieVagaId, setDossieVagaId] = useState<string | null>(null);
  const [resultadoOpen, setResultadoOpen] = useState(false);
  const [selectedCandidatura, setSelectedCandidatura] = useState<any>(null);
  const [resultado, setResultado] = useState("");
  const [obsEmpresa, setObsEmpresa] = useState("");
  const [wizardConcluido, setWizardConcluido] = useState(false);

  const { data: empresa } = useQuery({
    queryKey: ["minha-empresa", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresas")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: vagas } = useQuery({
    queryKey: ["empresa-vagas", empresa?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vagas")
        .select("*, candidaturas(id, etapa, score_ia, parecer_secretaria, resultado, observacao_empresa, resultado_em, candidatos(nome_completo, email, area_atuacao_desejada, score_geral))")
        .eq("empresa_id", empresa!.id)
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!empresa,
  });

  const registrarResultado = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("candidaturas")
        .update({
          resultado,
          observacao_empresa: obsEmpresa || null,
          resultado_em: new Date().toISOString(),
          etapa: resultado === "contratado" ? "contratado" : "descontinuado",
        })
        .eq("id", selectedCandidatura.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Resultado registrado!");
      queryClient.invalidateQueries({ queryKey: ["empresa-vagas"] });
      setResultadoOpen(false);
      setResultado("");
      setObsEmpresa("");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const totalInscritos = vagas?.reduce((sum, v) => sum + ((v.candidaturas as any[])?.length ?? 0), 0) ?? 0;
  const totalEncaminhados = vagas?.reduce(
    (sum, v) => sum + ((v.candidaturas as any[])?.filter((c: any) => c.etapa === "encaminhado" || c.etapa === "contratado" || c.etapa === "descontinuado").length ?? 0), 0
  ) ?? 0;
  const totalContratados = vagas?.reduce(
    (sum, v) => sum + ((v.candidaturas as any[])?.filter((c: any) => c.resultado === "contratado").length ?? 0), 0
  ) ?? 0;
  const totalComResultado = vagas?.reduce(
    (sum, v) => sum + ((v.candidaturas as any[])?.filter((c: any) => c.resultado).length ?? 0), 0
  ) ?? 0;
  const taxaAssertividade = totalComResultado > 0 ? Math.round((totalContratados / totalComResultado) * 100) : 0;

  const etapaBadge = (etapa: string) => {
    const map: Record<string, string> = {
      inscrito: "bg-muted text-muted-foreground",
      analise: "bg-secondary/20 text-secondary",
      entrevista: "bg-primary/20 text-primary",
      encaminhado: "bg-accent/20 text-accent",
      contratado: "bg-accent text-accent-foreground",
      descontinuado: "bg-destructive/20 text-destructive",
    };
    return map[etapa] || "bg-muted text-muted-foreground";
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="container">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Portal da Empresa</h1>
              {empresa && <p className="text-muted-foreground">{empresa.nome}</p>}
            </div>
            <NovaVagaDialog
              open={vagaDialogOpen}
              onOpenChange={setVagaDialogOpen}
              empresaId={empresa?.id}
              onVagaCriada={(id) => setDossieVagaId(id)}
            />
          </div>

          {!empresa ? (
            <CadastroEmpresaForm />
          ) : (empresa.pct_preenchimento ?? 0) < 100 && !wizardConcluido ? (
            <PrimeiroAcessoWizard
              empresa={empresa}
              onConcluir={() => {
                setWizardConcluido(true);
                queryClient.invalidateQueries({ queryKey: ["minha-empresa"] });
              }}
            />
          ) : (
            <>
              {/* Stats */}
              <div className="mb-6 grid gap-4 sm:grid-cols-4">
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Briefcase className="h-8 w-8 text-primary" />
                    <div>
                      <p className="text-2xl font-bold">{vagas?.length ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Vagas publicadas</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Users className="h-8 w-8 text-secondary" />
                    <div>
                      <p className="text-2xl font-bold">{totalInscritos}</p>
                      <p className="text-xs text-muted-foreground">Candidatos inscritos</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Send className="h-8 w-8 text-accent" />
                    <div>
                      <p className="text-2xl font-bold">{totalEncaminhados}</p>
                      <p className="text-xs text-muted-foreground">Encaminhados</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Trophy className="h-8 w-8 text-accent" />
                    <div>
                      <p className="text-2xl font-bold">{taxaAssertividade}%</p>
                      <p className="text-xs text-muted-foreground">Taxa de assertividade</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Tabs defaultValue="vagas">
                <TabsList className="mb-6">
                  <TabsTrigger value="vagas"><Briefcase className="mr-1 h-4 w-4" /> Vagas</TabsTrigger>
                  <TabsTrigger value="encaminhados"><Send className="mr-1 h-4 w-4" /> Encaminhados</TabsTrigger>
                  <TabsTrigger value="historico"><History className="mr-1 h-4 w-4" /> Histórico</TabsTrigger>
                  <TabsTrigger value="programas"><GraduationCap className="mr-1 h-4 w-4" /> Programas</TabsTrigger>
                  <TabsTrigger value="interacoes"><MessageSquare className="mr-1 h-4 w-4" /> Interações</TabsTrigger>
                  <TabsTrigger value="info"><Building2 className="mr-1 h-4 w-4" /> Empresa</TabsTrigger>
                </TabsList>

                {/* VAGAS */}
                <TabsContent value="vagas">
                  <div className="space-y-4">
                    {vagas?.map((vaga) => (
                      <Card key={vaga.id}>
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-lg">{vaga.titulo}</CardTitle>
                              <CardDescription>{vaga.area} · {vaga.modalidade} · {vaga.nivel}</CardDescription>
                              <CBOBadge codigo={(vaga as any).cbo_codigo} titulo={(vaga as any).cbo_titulo} className="mt-1" />
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={vaga.status === "aberta" ? "default" : "secondary"}>
                                {vaga.status === "aberta" ? "Publicada" : vaga.status === "rascunho" ? "Rascunho" : vaga.status}
                              </Badge>
                              <Button size="sm" variant="outline" onClick={() => setDossieVagaId(vaga.id)}>
                                <FileText className="mr-1 h-3.5 w-3.5" /> Dossiê
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-4 text-sm">
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Users className="h-4 w-4" />
                              {(vaga.candidaturas as any[])?.length ?? 0} inscritos
                            </span>
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Send className="h-4 w-4" />
                              {(vaga.candidaturas as any[])?.filter((c: any) => ["encaminhado", "contratado", "descontinuado"].includes(c.etapa)).length ?? 0} encaminhados
                            </span>
                            {(vaga as any).salario_faixa && (
                              <Badge variant="outline">{(vaga as any).salario_faixa}</Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {!vagas?.length && (
                      <Card>
                        <CardContent className="py-12 text-center text-muted-foreground">
                          Nenhuma vaga criada. Clique em "Nova Vaga" para começar.
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* ENCAMINHADOS */}
                <TabsContent value="encaminhados">
                  <div className="space-y-4">
                    {vagas?.flatMap((vaga) =>
                      ((vaga.candidaturas as any[]) ?? [])
                        .filter((c: any) => ["encaminhado", "contratado", "descontinuado"].includes(c.etapa))
                        .map((c: any) => (
                          <Card key={c.id}>
                            <CardContent className="flex items-center justify-between p-4">
                              <div className="flex-1">
                                <p className="font-medium">{c.candidatos?.nome_completo}</p>
                                <p className="text-sm text-muted-foreground">
                                  Vaga: {vaga.titulo} · Área: {c.candidatos?.area_atuacao_desejada || "—"}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <Badge className={etapaBadge(c.etapa)}>{c.etapa}</Badge>
                                  {c.score_ia != null && <Badge variant="outline">Score: {c.score_ia}</Badge>}
                                </div>
                                {c.parecer_secretaria && (
                                  <p className="mt-2 text-sm text-muted-foreground border-l-2 border-muted pl-3">
                                    <strong>Parecer:</strong> {c.parecer_secretaria}
                                  </p>
                                )}
                                {c.resultado && (
                                  <p className="mt-1 text-sm">
                                    <strong>Resultado:</strong> {c.resultado}
                                    {c.observacao_empresa && ` — ${c.observacao_empresa}`}
                                  </p>
                                )}
                              </div>
                              {!c.resultado && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedCandidatura(c);
                                    setResultadoOpen(true);
                                  }}
                                >
                                  Registrar resultado
                                </Button>
                              )}
                            </CardContent>
                          </Card>
                        ))
                    )}
                    {!vagas?.some((v) => (v.candidaturas as any[])?.some((c: any) => ["encaminhado", "contratado", "descontinuado"].includes(c.etapa))) && (
                      <Card>
                        <CardContent className="py-12 text-center text-muted-foreground">
                          Nenhum candidato encaminhado ainda.
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* HISTÓRICO */}
                <TabsContent value="historico">
                  <div className="mb-4">
                    <Card>
                      <CardContent className="flex items-center gap-6 p-6">
                        <div className="text-center">
                          <p className="text-3xl font-bold text-accent">{totalContratados}</p>
                          <p className="text-sm text-muted-foreground">Contratados</p>
                        </div>
                        <div className="text-center">
                          <p className="text-3xl font-bold">{totalComResultado}</p>
                          <p className="text-sm text-muted-foreground">Total avaliados</p>
                        </div>
                        <div className="text-center">
                          <p className="text-3xl font-bold text-primary">{taxaAssertividade}%</p>
                          <p className="text-sm text-muted-foreground">Assertividade</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  <div className="space-y-2">
                    {vagas?.flatMap((vaga) =>
                      ((vaga.candidaturas as any[]) ?? [])
                        .filter((c: any) => c.resultado)
                        .map((c: any) => (
                          <Card key={c.id}>
                            <CardContent className="flex items-center justify-between p-3">
                              <div>
                                <p className="font-medium text-sm">{c.candidatos?.nome_completo}</p>
                                <p className="text-xs text-muted-foreground">{vaga.titulo}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                {c.resultado === "contratado" ? (
                                  <Badge className="bg-accent text-accent-foreground"><Trophy className="mr-1 h-3 w-3" /> Contratado</Badge>
                                ) : (
                                  <Badge variant="secondary"><XCircle className="mr-1 h-3 w-3" /> Não contratado</Badge>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {c.resultado_em ? new Date(c.resultado_em).toLocaleDateString("pt-BR") : ""}
                                </span>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                    )}
                  </div>
                </TabsContent>

                {/* PROGRAMAS */}
                <TabsContent value="programas">
                  {empresa?.id ? (
                    <EmpresaProgramas empresaId={empresa.id} />
                  ) : (
                    <p className="text-sm text-muted-foreground">Cadastre sua empresa primeiro.</p>
                  )}
                </TabsContent>

                {/* INTERAÇÕES */}
                <TabsContent value="interacoes">
                  {empresa?.id && <InteracoesEmpresaPanel empresaId={empresa.id} canEdit={false} />}
                </TabsContent>

                {/* INFO */}
                <TabsContent value="info">
                  <div className="space-y-4">
                    {/* Progress bar */}
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-medium">Completude do perfil</p>
                          <span className="text-sm font-bold text-primary">{empresa.pct_preenchimento ?? 0}%</span>
                        </div>
                        <Progress value={empresa.pct_preenchimento ?? 0} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">Preencha todas as seções para melhorar sua visibilidade na plataforma.</p>
                      </CardContent>
                    </Card>

                    <Accordion type="multiple" defaultValue={["dados-gerais"]} className="space-y-2">
                      <AccordionItem value="dados-gerais" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><Building2 className="h-4 w-4" /> Dados Gerais</span></AccordionTrigger>
                        <AccordionContent><EditarEmpresaForm empresa={empresa} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="localizacao" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Localização</span></AccordionTrigger>
                        <AccordionContent><EditarLocalizacao empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="responsavel" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><UserCircle className="h-4 w-4" /> Responsável</span></AccordionTrigger>
                        <AccordionContent><EditarResponsavel empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="pessoas" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><Users className="h-4 w-4" /> Pessoas & RH</span></AccordionTrigger>
                        <AccordionContent><EditarPessoas empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="economico" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Econômico & Mercado</span></AccordionTrigger>
                        <AccordionContent><EditarEconomico empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="inovacao" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><Lightbulb className="h-4 w-4" /> Inovação & Tecnologia</span></AccordionTrigger>
                        <AccordionContent><EditarInovacao empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="esg" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><Leaf className="h-4 w-4" /> ESG & Sustentabilidade</span></AccordionTrigger>
                        <AccordionContent><EditarESG empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="relacionamento" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><Handshake className="h-4 w-4" /> Relacionamento</span></AccordionTrigger>
                        <AccordionContent><EditarRelacionamento empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="cnae" className="border rounded-lg px-2">
                        <AccordionTrigger className="text-base font-semibold"><span className="flex items-center gap-2"><FileText className="h-4 w-4" /> CNAE</span></AccordionTrigger>
                        <AccordionContent><EditarCNAE empresaId={empresa.id} /></AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </main>
      <Footer />

      {/* Resultado modal */}
      <Dialog open={resultadoOpen} onOpenChange={setResultadoOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar resultado</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Resultado</Label>
              <Select value={resultado} onValueChange={setResultado}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="contratado">Contratado ✅</SelectItem>
                  <SelectItem value="nao_contratado">Não contratado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Observação (opcional)</Label>
              <Textarea
                placeholder="Conte-nos mais sobre a decisão..."
                value={obsEmpresa}
                onChange={(e) => setObsEmpresa(e.target.value)}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => registrarResultado.mutate()}
              disabled={!resultado || registrarResultado.isPending}
            >
              {registrarResultado.isPending ? "Salvando..." : "Confirmar resultado"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <VagaPerfilamentoPanel vagaId={dossieVagaId} onClose={() => setDossieVagaId(null)} role="empresa" />
    </div>
  );
}
