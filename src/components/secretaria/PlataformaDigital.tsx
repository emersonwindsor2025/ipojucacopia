import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Monitor, Smartphone, Users, Clock, CheckCircle2, Circle } from "lucide-react";

const modulosPlataforma = [
  {
    modulo: "Portal do Empreendedor",
    descricao: "Cadastro unificado, solicitação de alvará digital, consulta de pendências e emissão de certidões",
    status: "Em desenvolvimento",
    progresso: 45,
    funcionalidades: ["Cadastro empresarial unificado", "Alvará digital com prazo de 5 dias", "Consulta de pendências fiscais", "Emissão de certidões negativas", "Chat com atendente da secretaria"],
  },
  {
    modulo: "Mapa de Oportunidades",
    descricao: "Visualização georreferenciada de vagas, licitações, editais e programas disponíveis",
    status: "Planejado",
    progresso: 15,
    funcionalidades: ["Mapa interativo com vagas por região", "Filtros por setor e porte", "Alertas personalizados de editais", "Integração com compras públicas", "Painel de oportunidades Suape"],
  },
  {
    modulo: "Hub de Capacitação",
    descricao: "Catálogo de cursos, inscrições online e acompanhamento de certificações",
    status: "Em desenvolvimento",
    progresso: 30,
    funcionalidades: ["Catálogo de cursos SENAI/IFPE/Sebrae", "Inscrição online com priorização", "Trilhas de aprendizagem personalizadas", "Certificados digitais", "Avaliação de impacto pós-curso"],
  },
  {
    modulo: "Marketplace Local",
    descricao: "Vitrine digital para produtos e serviços de empresas de Ipojuca",
    status: "Planejado",
    progresso: 5,
    funcionalidades: ["Catálogo de produtos por setor", "Conexão fornecedor-comprador local", "Integração com e-commerce", "Selo 'Feito em Ipojuca'", "Ranking de fornecedores por avaliação"],
  },
  {
    modulo: "Painel de Indicadores Públicos",
    descricao: "Dashboard público com indicadores econômicos, sociais e ambientais do município",
    status: "Em desenvolvimento",
    progresso: 60,
    funcionalidades: ["PIB e emprego em tempo real", "Indicadores ESG municipais", "Comparativo com outros municípios", "Relatórios automáticos trimestrais", "API aberta para pesquisadores"],
  },
  {
    modulo: "App Mobile Empreendedor",
    descricao: "Versão mobile com notificações push, QR Code para eventos e atendimento via WhatsApp",
    status: "Planejado",
    progresso: 10,
    funcionalidades: ["Push notifications de editais", "Check-in em eventos via QR Code", "Chat direto com secretaria", "Acompanhamento de processos", "Agenda de eventos e capacitações"],
  },
];

const cronograma = [
  { fase: "MVP (0-6 meses)", entregas: "Portal do Empreendedor + Painel de Indicadores", investimento: "R$ 450k", status: "Em andamento" },
  { fase: "Fase 2 (6-12 meses)", entregas: "Hub de Capacitação + Mapa de Oportunidades", investimento: "R$ 680k", status: "Planejado" },
  { fase: "Fase 3 (12-18 meses)", entregas: "Marketplace Local + integrações", investimento: "R$ 520k", status: "Planejado" },
  { fase: "Fase 4 (18-24 meses)", entregas: "App Mobile + API aberta + IA", investimento: "R$ 750k", status: "Planejado" },
];

const metricas = [
  { metrica: "Empresas cadastradas", meta: "2.500", atual: "847", progresso: 34 },
  { metrica: "Alvarás digitais emitidos", meta: "1.000/ano", atual: "0 (em dev)", progresso: 0 },
  { metrica: "Cursos com inscrição online", meta: "50", atual: "12", progresso: 24 },
  { metrica: "Tempo médio de atendimento", meta: "< 48h", atual: "5 dias", progresso: 40 },
  { metrica: "NPS da plataforma", meta: "> 60", atual: "N/A", progresso: 0 },
  { metrica: "Downloads app mobile", meta: "5.000", atual: "0 (planejado)", progresso: 0 },
];

export function PlataformaDigital() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Monitor className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">6</p>
          <p className="text-sm text-muted-foreground">Módulos Planejados</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Clock className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">24 meses</p>
          <p className="text-sm text-muted-foreground">Horizonte de Entrega</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Users className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">2.500</p>
          <p className="text-sm text-muted-foreground">Meta de Empresas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Smartphone className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">R$ 2,4M</p>
          <p className="text-sm text-muted-foreground">Investimento Total</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="modulos">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="modulos">Módulos</TabsTrigger>
          <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
        </TabsList>

        <TabsContent value="modulos" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modulosPlataforma.map(m => (
              <Card key={m.modulo}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{m.modulo}</CardTitle>
                    <Badge variant={m.status === "Em desenvolvimento" ? "default" : "secondary"}>{m.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{m.descricao}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Progresso</span>
                      <span className="text-foreground font-medium">{m.progresso}%</span>
                    </div>
                    <Progress value={m.progresso} className="h-2" />
                  </div>
                  <div className="space-y-1">
                    {m.funcionalidades.map(f => (
                      <div key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                        {m.progresso > 30 ? <CheckCircle2 className="h-3 w-3 text-primary" /> : <Circle className="h-3 w-3" />}
                        {f}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="cronograma" className="space-y-4">
          <Card><CardContent className="pt-6">
            {cronograma.map((c, i) => (
              <div key={c.fase} className={`flex gap-4 pb-4 ${i < cronograma.length - 1 ? "border-b mb-4" : ""}`}>
                <div className="flex flex-col items-center">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold ${c.status === "Em andamento" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                  {i < cronograma.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                </div>
                <div>
                  <p className="font-medium text-foreground">{c.fase}</p>
                  <p className="text-sm text-muted-foreground">{c.entregas}</p>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline">{c.investimento}</Badge>
                    <Badge variant={c.status === "Em andamento" ? "default" : "secondary"}>{c.status}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="metricas" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metricas.map(m => (
              <Card key={m.metrica}>
                <CardContent className="pt-6 space-y-2">
                  <p className="text-sm font-medium text-foreground">{m.metrica}</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Atual: {m.atual}</span>
                    <span className="text-muted-foreground">Meta: {m.meta}</span>
                  </div>
                  <Progress value={m.progresso} className="h-2" />
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
