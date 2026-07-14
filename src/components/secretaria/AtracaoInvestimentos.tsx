import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Landmark, MapPin, Briefcase, TrendingUp } from "lucide-react";

const setoresEstrategicos = [
  { setor: "Energia Renovável (Solar/Eólica)", potencial: 95, investimentoEstimado: "R$ 1,2B", empregos: 3200, justificativa: "Irradiação solar privilegiada + ventos costeiros + proximidade Suape" },
  { setor: "Logística & Armazenagem", potencial: 88, investimentoEstimado: "R$ 890M", empregos: 2800, justificativa: "Porto de Suape como hub multimodal, demanda reprimida por armazéns" },
  { setor: "Descomissionamento Offshore", potencial: 85, investimentoEstimado: "R$ 2,4B", empregos: 4500, justificativa: "Estaleiro Atlântico Sul + 50+ plataformas para desativar até 2035" },
  { setor: "Turismo de Luxo/Experiência", potencial: 78, investimentoEstimado: "R$ 450M", empregos: 1800, justificativa: "Porto de Galinhas como marca internacional, terrenos disponíveis" },
  { setor: "Agroindústria (Cachaça, Bioenergia)", potencial: 65, investimentoEstimado: "R$ 120M", empregos: 900, justificativa: "Tradição canavieira + potencial de IG + biomassa" },
  { setor: "Tecnologia & Serviços Digitais", potencial: 60, investimentoEstimado: "R$ 85M", empregos: 600, justificativa: "Custo operacional menor que Recife + qualidade de vida" },
];

const setoresChart = setoresEstrategicos.map(s => ({ name: s.setor.substring(0, 20) + "…", potencial: s.potencial }));

const projetosEmCurso = [
  { projeto: "Terminal de GNL Suape", investidor: "Grupo Shell/Cosan", valor: "R$ 3,2B", fase: "Licenciamento", empregos: 1200, previsao: "2027" },
  { projeto: "Parque Solar Ipojuca I", investidor: "EDP Renováveis", valor: "R$ 280M", fase: "Aprovado", empregos: 450, previsao: "2026" },
  { projeto: "Centro Logístico Suape Sul", investidor: "GLP/Brookfield", valor: "R$ 420M", fase: "Construção", empregos: 800, previsao: "2025" },
  { projeto: "Resort Maracaípe Premium", investidor: "Grupo Pestana", valor: "R$ 180M", fase: "Projeto", empregos: 320, previsao: "2028" },
  { projeto: "Hub de Descomissionamento", investidor: "Petrobras/ANP", valor: "R$ 1,8B", fase: "Estudo", empregos: 2500, previsao: "2027" },
];

const estrategias = [
  { estrategia: "Portfólio de Oportunidades Digital", descricao: "Plataforma web com terrenos, incentivos, mão de obra e infraestrutura disponíveis para investidores", prazo: "6 meses", investimento: "R$ 350k" },
  { estrategia: "Roadshows internacionais", descricao: "Participação em feiras de investimento em Dubai, Houston, Oslo e São Paulo", prazo: "Anual", investimento: "R$ 1,2M/ano" },
  { estrategia: "Escritório de Apoio ao Investidor", descricao: "One-stop-shop para licenciamento, incentivos e conexão com fornecedores locais", prazo: "12 meses", investimento: "R$ 800k/ano" },
  { estrategia: "Programa de Incentivos Diferenciados", descricao: "Pacote fiscal competitivo com ISS reduzido, IPTU social e terreno a preço simbólico", prazo: "Imediato", investimento: "R$ 5M/ano (renúncia)" },
  { estrategia: "Parceria com SUAPE e SDEC-PE", descricao: "Articulação estadual para incluir Ipojuca no portfólio de atração de investimentos do estado", prazo: "3 meses", investimento: "R$ 200k" },
];

export function AtracaoInvestimentos() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Landmark className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">R$ 5,9B</p>
          <p className="text-sm text-muted-foreground">Pipeline de Investimentos</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <MapPin className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">6</p>
          <p className="text-sm text-muted-foreground">Setores Estratégicos</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">5</p>
          <p className="text-sm text-muted-foreground">Projetos em Curso</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <TrendingUp className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">5.270</p>
          <p className="text-sm text-muted-foreground">Empregos Pipeline</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="setores">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="setores">Setores Estratégicos</TabsTrigger>
          <TabsTrigger value="projetos">Projetos em Curso</TabsTrigger>
          <TabsTrigger value="estrategias">Estratégias</TabsTrigger>
        </TabsList>

        <TabsContent value="setores" className="space-y-4">
          <Card><CardHeader><CardTitle>Potencial de Atração por Setor</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={setoresChart} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis dataKey="name" type="category" width={160} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="potencial" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {setoresEstrategicos.map(s => (
              <Card key={s.setor}>
                <CardContent className="pt-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-foreground text-sm">{s.setor}</p>
                    <Badge>{s.potencial}/100</Badge>
                  </div>
                  <Progress value={s.potencial} className="h-2" />
                  <p className="text-xs text-muted-foreground">{s.justificativa}</p>
                  <div className="flex gap-3 text-xs text-muted-foreground">
                    <span>Investimento: {s.investimentoEstimado}</span>
                    <span>Empregos: {s.empregos.toLocaleString()}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="projetos" className="space-y-4">
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Projeto</TableHead>
                <TableHead>Investidor</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Fase</TableHead>
                <TableHead className="text-right">Empregos</TableHead>
                <TableHead>Previsão</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {projetosEmCurso.map(p => (
                  <TableRow key={p.projeto}>
                    <TableCell className="font-medium">{p.projeto}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.investidor}</TableCell>
                    <TableCell className="text-right">{p.valor}</TableCell>
                    <TableCell><Badge variant={p.fase === "Construção" ? "default" : "secondary"}>{p.fase}</Badge></TableCell>
                    <TableCell className="text-right">{p.empregos.toLocaleString()}</TableCell>
                    <TableCell>{p.previsao}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="estrategias" className="space-y-4">
          {estrategias.map((e, i) => (
            <Card key={e.estrategia}>
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">{i + 1}</div>
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">{e.estrategia}</p>
                    <p className="text-sm text-muted-foreground">{e.descricao}</p>
                    <div className="flex gap-3 text-xs">
                      <Badge variant="outline">Prazo: {e.prazo}</Badge>
                      <Badge variant="outline">Investimento: {e.investimento}</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
