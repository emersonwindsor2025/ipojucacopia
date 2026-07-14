import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { GraduationCap, BookOpen, Target, Clock } from "lucide-react";

const demandas = [
  { competencia: "Soldagem (TIG/MIG/Eletrodo)", demanda: 342, ofertaLocal: false, setor: "Indústria/Naval", urgencia: "Crítica" },
  { competencia: "Instrumentação industrial", demanda: 289, ofertaLocal: false, setor: "Petroquímica", urgencia: "Crítica" },
  { competencia: "Atendimento bilíngue (EN/ES)", demanda: 267, ofertaLocal: false, setor: "Turismo", urgencia: "Alta" },
  { competencia: "Marketing digital / e-commerce", demanda: 234, ofertaLocal: true, setor: "Comércio/Serviços", urgencia: "Alta" },
  { competencia: "Gestão financeira para MEI", demanda: 198, ofertaLocal: true, setor: "Todos", urgencia: "Média" },
  { competencia: "Caldeiraria e tubulação", demanda: 187, ofertaLocal: false, setor: "Naval/Manutenção", urgencia: "Crítica" },
  { competencia: "Cozinha profissional / gastronomia", demanda: 156, ofertaLocal: true, setor: "Alimentação/Turismo", urgencia: "Média" },
  { competencia: "Técnico em meio ambiente", demanda: 134, ofertaLocal: false, setor: "Indústria/Agro", urgencia: "Alta" },
  { competencia: "Operação de empilhadeira/grua", demanda: 123, ofertaLocal: false, setor: "Logística", urgencia: "Alta" },
  { competencia: "NR-10/NR-35 (segurança)", demanda: 112, ofertaLocal: true, setor: "Indústria/Construção", urgencia: "Média" },
];

const trilhas = [
  {
    nome: "Trilha 1 — Inclusão Produtiva",
    publico: "MEIs, informais, jovens em vulnerabilidade",
    vagas: 800,
    duracao: "40-80h",
    investimento: "R$ 1,8M",
    cursos: ["Gestão financeira básica", "Marketing digital iniciante", "Atendimento ao cliente", "Formalização e MEI", "Educação financeira"],
    parceiro: "Sebrae + SESC",
  },
  {
    nome: "Trilha 2 — Qualificação Técnica",
    publico: "Trabalhadores ativos, candidatos com ensino médio",
    vagas: 500,
    duracao: "160-400h",
    investimento: "R$ 4,2M",
    cursos: ["Soldagem TIG/MIG", "Instrumentação industrial", "Caldeiraria", "Técnico em meio ambiente", "Operador de empilhadeira/grua"],
    parceiro: "SENAI-PE + IFPE",
  },
  {
    nome: "Trilha 3 — Aceleração Empresarial",
    publico: "EPPs em crescimento, empresas com P&D",
    vagas: 150,
    duracao: "80-200h",
    investimento: "R$ 2,1M",
    cursos: ["Gestão estratégica", "Internacionalização", "Inovação aberta", "ESG e sustentabilidade", "E-commerce avançado"],
    parceiro: "UFPE + UPE + Sebrae",
  },
];

const escolaridadeData = [
  { nivel: "Fund. Incompleto", pct: 12, cor: "#ef4444" },
  { nivel: "Fund. Completo", pct: 18, cor: "#f59e0b" },
  { nivel: "Médio Completo", pct: 38, cor: "#3b82f6" },
  { nivel: "Técnico", pct: 14, cor: "#10b981" },
  { nivel: "Superior", pct: 13, cor: "#8b5cf6" },
  { nivel: "Pós-graduação", pct: 5, cor: "#06b6d4" },
];

const cronograma = [
  { fase: "Fase 1 (0-6 meses)", acoes: "Mapeamento de demanda, convênios SENAI/IFPE, seleção de instrutores", status: "Planejamento" },
  { fase: "Fase 2 (6-12 meses)", acoes: "Início Trilha 1 (Inclusão), abertura de turmas técnicas Trilha 2", status: "Execução" },
  { fase: "Fase 3 (12-18 meses)", acoes: "Trilha 3 (Aceleração), primeiras certificações, avaliação de impacto", status: "Expansão" },
  { fase: "Fase 4 (18-24 meses)", acoes: "Consolidação, novas turmas baseadas em demanda real, centro permanente", status: "Consolidação" },
];

export function QualificacaoCapacitacao() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">1.450</p>
          <p className="text-sm text-muted-foreground">Vagas Planejadas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">15</p>
          <p className="text-sm text-muted-foreground">Cursos Propostos</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Target className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">R$ 8,1M</p>
          <p className="text-sm text-muted-foreground">Investimento Total</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Clock className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">24 meses</p>
          <p className="text-sm text-muted-foreground">Horizonte do Plano</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="demandas">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="demandas">Demandas</TabsTrigger>
          <TabsTrigger value="trilhas">Trilhas</TabsTrigger>
          <TabsTrigger value="escolaridade">Escolaridade</TabsTrigger>
          <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
        </TabsList>

        <TabsContent value="demandas" className="space-y-4">
          <Card><CardHeader><CardTitle>Top 10 Competências Mais Demandadas</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demandas} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="competencia" type="category" width={180} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="demanda" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Competência</TableHead>
                <TableHead className="text-right">Demanda</TableHead>
                <TableHead>Oferta Local</TableHead>
                <TableHead>Urgência</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {demandas.map(d => (
                  <TableRow key={d.competencia}>
                    <TableCell className="font-medium">{d.competencia}</TableCell>
                    <TableCell className="text-right">{d.demanda}</TableCell>
                    <TableCell><Badge variant={d.ofertaLocal ? "default" : "destructive"}>{d.ofertaLocal ? "Sim" : "Não"}</Badge></TableCell>
                    <TableCell><Badge variant={d.urgencia === "Crítica" ? "destructive" : d.urgencia === "Alta" ? "secondary" : "outline"}>{d.urgencia}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="trilhas" className="space-y-4">
          {trilhas.map(t => (
            <Card key={t.nome}>
              <CardHeader><CardTitle className="text-base">{t.nome}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div><span className="font-medium text-foreground">Público:</span> <span className="text-muted-foreground">{t.publico}</span></div>
                  <div><span className="font-medium text-foreground">Vagas:</span> <span className="text-muted-foreground">{t.vagas}</span></div>
                  <div><span className="font-medium text-foreground">Duração:</span> <span className="text-muted-foreground">{t.duracao}</span></div>
                  <div><span className="font-medium text-foreground">Investimento:</span> <span className="text-muted-foreground">{t.investimento}</span></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Cursos</p>
                  <div className="flex flex-wrap gap-1">{t.cursos.map(c => <Badge key={c} variant="outline">{c}</Badge>)}</div>
                </div>
                <p className="text-sm"><span className="font-medium text-foreground">Parceiro:</span> <span className="text-muted-foreground">{t.parceiro}</span></p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="escolaridade" className="space-y-4">
          <Card><CardHeader><CardTitle>Escolaridade dos Empreendedores de Ipojuca</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={escolaridadeData} cx="50%" cy="50%" outerRadius={90} dataKey="pct" label={({ nivel, pct }) => `${nivel}: ${pct}%`}>
                      {escolaridadeData.map((d, i) => <Cell key={i} fill={d.cor} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cronograma" className="space-y-4">
          <Card><CardContent className="pt-6">
            {cronograma.map((c, i) => (
              <div key={c.fase} className={`flex gap-4 pb-4 ${i < cronograma.length - 1 ? "border-b mb-4" : ""}`}>
                <div className="flex flex-col items-center">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">{i + 1}</div>
                  {i < cronograma.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                </div>
                <div>
                  <p className="font-medium text-foreground">{c.fase}</p>
                  <p className="text-sm text-muted-foreground">{c.acoes}</p>
                  <Badge variant="secondary" className="mt-1">{c.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
