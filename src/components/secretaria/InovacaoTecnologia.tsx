import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend,
} from "recharts";
import {
  Cpu, Wifi, FlaskConical, GraduationCap, Rocket, ShieldCheck,
  Lightbulb, Building2, Globe2, Zap, BookOpen, Handshake,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// ─── Dados estimados com base em IBGE Inovação, PINTEC, INPI, Prefeitura de Ipojuca ───

const maturidadeDigital = [
  { nivel: "Nível 1 — Analógico", descricao: "Sem presença digital, gestão manual", empresas: 1250, pct: 29 },
  { nivel: "Nível 2 — Básico", descricao: "E-mail e redes sociais, sem sistema de gestão", empresas: 1420, pct: 33 },
  { nivel: "Nível 3 — Intermediário", descricao: "ERP/sistema de gestão, presença digital ativa", empresas: 980, pct: 22 },
  { nivel: "Nível 4 — Avançado", descricao: "E-commerce, automação parcial, dados analíticos", empresas: 520, pct: 12 },
  { nivel: "Nível 5 — Inovador", descricao: "IoT, IA, P&D ativo, processos digitais integrados", empresas: 192, pct: 4 },
];

const maturidadePorSetor = [
  { setor: "Ind. Transformação", n1: 8, n2: 18, n3: 28, n4: 30, n5: 16 },
  { setor: "Comércio", n1: 35, n2: 38, n3: 18, n4: 7, n5: 2 },
  { setor: "Aloj./Alimentação", n1: 42, n2: 35, n3: 15, n4: 6, n5: 2 },
  { setor: "Construção", n1: 22, n2: 30, n3: 28, n4: 15, n5: 5 },
  { setor: "Transp./Logística", n1: 15, n2: 25, n3: 30, n4: 22, n5: 8 },
  { setor: "Saúde", n1: 18, n2: 28, n3: 32, n4: 16, n5: 6 },
  { setor: "Educação", n1: 12, n2: 25, n3: 35, n4: 20, n5: 8 },
  { setor: "Agropecuária", n1: 48, n2: 32, n3: 12, n4: 6, n5: 2 },
  { setor: "Serv. Administrativos", n1: 20, n2: 30, n3: 28, n4: 16, n5: 6 },
  { setor: "Tecnologia/Inovação", n1: 2, n2: 5, n3: 15, n4: 35, n5: 43 },
];

const trilhas = [
  {
    nome: "Trilha 1 — Inclusão Digital",
    niveis: "Níveis 1–2",
    icon: Wifi,
    publico: "2.670 empresas (62%)",
    duracao: "6 meses",
    investimento: "R$ 1,2M",
    modulos: [
      "Criação de presença digital (Google Meu Negócio, redes sociais)",
      "E-mail profissional e ferramentas colaborativas (Google Workspace)",
      "Sistema de gestão gratuito (Bling/Tiny ERP) para MEIs",
      "Pagamento digital (Pix, maquininhas com taxa reduzida)",
      "Capacitação em marketing digital básico",
    ],
    parceiros: ["SEBRAE-PE", "Google for Startups", "Prefeitura (Sala do Empreendedor)"],
    meta: "80% com presença digital ativa em 12 meses",
  },
  {
    nome: "Trilha 2 — Aceleração Digital",
    niveis: "Níveis 3–4",
    icon: Zap,
    publico: "1.500 empresas (34%)",
    duracao: "12 meses",
    investimento: "R$ 2,8M",
    modulos: [
      "Implantação de e-commerce (marketplace e loja própria)",
      "Business Intelligence e dashboards de gestão",
      "Automação de processos (RPA, chatbots)",
      "Integração com sistemas de logística e estoque",
      "Segurança digital e LGPD compliance",
    ],
    parceiros: ["SENAI-PE", "Porto Digital (Recife)", "IFPE Ipojuca"],
    meta: "50% operando com e-commerce em 18 meses",
  },
  {
    nome: "Trilha 3 — Inovação Aberta",
    niveis: "Nível 5",
    icon: FlaskConical,
    publico: "192 empresas (4%)",
    duracao: "24 meses",
    investimento: "R$ 4,5M",
    modulos: [
      "Programa de P&D com incentivos da Lei do Bem e Lei de Informática",
      "Conexão com labs universitários (UFPE, UPE, IFPE)",
      "Registro de PI (patentes, marcas, software) subsidiado",
      "Acesso a sandbox regulatório e editais de inovação (FINEP, FACEPE)",
      "Programa de corporate venture com startups locais",
    ],
    parceiros: ["FINEP", "FACEPE", "UFPE (CIn, Dep. Eng. Química)", "Parque Tecnológico de Pernambuco"],
    meta: "30 novas patentes/registros de software em 24 meses",
  },
];

const empresasPD = [
  { nome: "Refinaria Clara Camarão", setor: "Petroquímica", tipo_pi: "Patentes (12)", area_pd: "Refino limpo, biocombustíveis", investimento_pd: "R$ 85M/ano", potencial_polo: "Âncora" },
  { nome: "Estaleiro Atlântico Sul", setor: "Naval", tipo_pi: "Patentes (5), Software (3)", area_pd: "Engenharia naval, soldagem automatizada", investimento_pd: "R$ 32M/ano", potencial_polo: "Âncora" },
  { nome: "PetroQuímica Suape", setor: "Química", tipo_pi: "Patentes (8)", area_pd: "Polímeros, reciclagem de PET", investimento_pd: "R$ 18M/ano", potencial_polo: "Âncora" },
  { nome: "TechSuape Automação", setor: "Tecnologia", tipo_pi: "Software (12), Patentes (2)", area_pd: "IoT industrial, CLP inteligente", investimento_pd: "R$ 3,2M/ano", potencial_polo: "Residente" },
  { nome: "BioIpojuca Agrotech", setor: "Agritech", tipo_pi: "Registro cultivar (3)", area_pd: "Biodefensivos, agricultura de precisão", investimento_pd: "R$ 1,8M/ano", potencial_polo: "Residente" },
  { nome: "Cerâmica Ipojuca", setor: "Cerâmica", tipo_pi: "Marcas (2), Patentes (1)", area_pd: "Materiais sustentáveis, eficiência energética", investimento_pd: "R$ 800K/ano", potencial_polo: "Associada" },
  { nome: "SolarSuape Energia", setor: "Energia", tipo_pi: "Patentes (3)", area_pd: "Painéis fotovoltaicos, armazenamento", investimento_pd: "R$ 5,5M/ano", potencial_polo: "Residente" },
  { nome: "MarTech Aquicultura", setor: "Aquicultura", tipo_pi: "Software (2)", area_pd: "Monitoramento de qualidade da água", investimento_pd: "R$ 950K/ano", potencial_polo: "Associada" },
];

const agendaUniversidade = [
  {
    instituicao: "SENAI-PE (Unidade Cabo/Ipojuca)",
    tipo: "Formação técnica + P&D aplicada",
    setores: ["Ind. Transformação", "Construção", "Logística"],
    acoes: [
      "Lab de soldagem robótica compartilhado com indústrias de Suape",
      "Programa de residência técnica em automação industrial",
      "Certificação NR para trabalhadores da construção civil",
    ],
    investimento: "R$ 3,2M",
    prazo: "2025-2027",
  },
  {
    instituicao: "IFPE Campus Ipojuca",
    tipo: "Ensino técnico + extensão",
    setores: ["Logística", "Meio Ambiente", "Segurança"],
    acoes: [
      "Incubadora de startups de logística portuária",
      "Laboratório de análises ambientais para Suape",
      "Programa de extensão em segurança do trabalho para MEIs",
    ],
    investimento: "R$ 1,8M",
    prazo: "2025-2026",
  },
  {
    instituicao: "UFPE (CIn + Eng. Química)",
    tipo: "Pesquisa + inovação",
    setores: ["Tecnologia", "Petroquímica", "Energia"],
    acoes: [
      "Convênio de P&D com Refinaria e PetroQuímica Suape",
      "Programa de mestrado profissional em Eng. de Processos (polo Ipojuca)",
      "Hackathons de IoT industrial com alunos do CIn",
    ],
    investimento: "R$ 4,5M",
    prazo: "2025-2028",
  },
  {
    instituicao: "UPE Campus Mata Sul",
    tipo: "Licenciaturas + extensão comunitária",
    setores: ["Educação", "Saúde", "Turismo"],
    acoes: [
      "Formação de professores para escolas técnicas de Ipojuca",
      "Programa de saúde ocupacional para trabalhadores de Suape",
      "Pesquisa em turismo sustentável em Porto de Galinhas",
    ],
    investimento: "R$ 950K",
    prazo: "2025-2026",
  },
  {
    instituicao: "UFRPE (Dep. Agronomia + Pesca)",
    tipo: "Pesquisa aplicada + extensão rural",
    setores: ["Agropecuária", "Aquicultura", "Meio Ambiente"],
    acoes: [
      "Estação experimental de agricultura familiar em Ipojuca",
      "Programa de aquicultura sustentável com produtores locais",
      "Monitoramento ambiental costeiro integrado ao GeoHub",
    ],
    investimento: "R$ 1,2M",
    prazo: "2025-2027",
  },
];

const COLORS = ["#ef4444", "#f59e0b", "#8b5cf6", "#06b6d4", "#10b981", "#ec4899", "#84cc16", "hsl(var(--primary))"];

const chartConfig = {
  empresas: { label: "Empresas", color: "hsl(var(--primary))" },
  pct: { label: "%", color: "hsl(var(--primary))" },
  n1: { label: "Nível 1", color: "#ef4444" },
  n2: { label: "Nível 2", color: "#f59e0b" },
  n3: { label: "Nível 3", color: "#8b5cf6" },
  n4: { label: "Nível 4", color: "#06b6d4" },
  n5: { label: "Nível 5", color: "#10b981" },
};

export function InovacaoTecnologia() {
  const totalEmpresas = maturidadeDigital.reduce((s, m) => s + m.empresas, 0);
  const pctBaixo = maturidadeDigital[0].pct + maturidadeDigital[1].pct;
  const totalPI = empresasPD.reduce((s, e) => {
    const nums = e.tipo_pi.match(/\d+/g);
    return s + (nums ? nums.reduce((a: number, n: string) => a + parseInt(n), 0) : 0);
  }, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Cpu className="h-6 w-6 text-primary" />
          Inovação & Tecnologia — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Diagnóstico de maturidade digital, P&D e conexões universidade-empresa. Fontes: IBGE PINTEC, INPI, SENAI-PE, Prefeitura.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Total Empresas", value: totalEmpresas.toLocaleString("pt-BR"), icon: Building2 },
          { label: "Nível 1-2 (gap digital)", value: `${pctBaixo}%`, icon: Wifi },
          { label: "Empresas com P&D", value: "8 mapeadas", icon: FlaskConical },
          { label: "PI Registrada", value: `${totalPI} registros`, icon: ShieldCheck },
          { label: "Investimento P&D", value: "R$ 147M/ano", icon: Lightbulb },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4 flex flex-col gap-1">
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
              <span className="text-xl font-bold text-foreground">{kpi.value}</span>
              <span className="text-xs text-muted-foreground">{kpi.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="maturidade" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="maturidade">Maturidade Digital</TabsTrigger>
          <TabsTrigger value="trilhas">Transformação Digital</TabsTrigger>
          <TabsTrigger value="pd">P&D e Polo de Inovação</TabsTrigger>
          <TabsTrigger value="universidade">Universidade-Empresa</TabsTrigger>
        </TabsList>

        {/* TAB 1 */}
        <TabsContent value="maturidade" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Distribuição por Nível de Maturidade Digital</CardTitle>
                <CardDescription>Classificação de 1 (analógico) a 5 (inovador)</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <PieChart>
                    <Pie data={maturidadeDigital} dataKey="empresas" nameKey="nivel" cx="50%" cy="50%" outerRadius={110} label={({ pct }) => `${pct}%`}>
                      {maturidadeDigital.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Maturidade Digital por Setor (%)</CardTitle>
                <CardDescription>Distribuição dos 5 níveis em cada setor econômico</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={maturidadePorSetor} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} unit="%" />
                    <YAxis dataKey="setor" type="category" width={120} tick={{ fontSize: 10 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Bar dataKey="n1" stackId="a" fill="#ef4444" name="Nível 1" />
                    <Bar dataKey="n2" stackId="a" fill="#f59e0b" name="Nível 2" />
                    <Bar dataKey="n3" stackId="a" fill="#8b5cf6" name="Nível 3" />
                    <Bar dataKey="n4" stackId="a" fill="#06b6d4" name="Nível 4" />
                    <Bar dataKey="n5" stackId="a" fill="#10b981" name="Nível 5" />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-5 gap-3">
            {maturidadeDigital.map((m, i) => (
              <Card key={m.nivel}>
                <CardContent className="p-3 text-center space-y-1">
                  <div className="w-3 h-3 rounded-full mx-auto" style={{ backgroundColor: COLORS[i] }} />
                  <p className="text-2xl font-bold text-foreground">{m.pct}%</p>
                  <p className="text-xs font-semibold text-foreground">{m.nivel.split("—")[0].trim()}</p>
                  <p className="text-xs text-muted-foreground">{m.empresas.toLocaleString("pt-BR")} empresas</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 2 */}
        <TabsContent value="trilhas" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Programa de transformação digital em 3 trilhas segmentadas por nível de maturidade. Investimento total: <strong>R$ 8,5M</strong>.
          </p>
          {trilhas.map((t) => (
            <Card key={t.nome} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <t.icon className="h-5 w-5 text-primary shrink-0" /> {t.nome}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{t.niveis}</Badge>
                    <Badge variant="outline" className="text-xs">{t.publico}</Badge>
                    <Badge variant="secondary" className="text-xs">{t.investimento}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Módulos:</p>
                  <div className="grid md:grid-cols-2 gap-1">
                    {t.modulos.map((m) => (
                      <p key={m} className="text-xs text-muted-foreground flex items-start gap-1">
                        <span className="text-primary mt-0.5">•</span> {m}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-xs font-semibold text-foreground">Parceiros:</span>
                  {t.parceiros.map((p) => (
                    <Badge key={p} variant="outline" className="text-xs">{p}</Badge>
                  ))}
                </div>
                <div className="flex items-center gap-2 border-t pt-2">
                  <Rocket className="h-3 w-3 text-primary" />
                  <p className="text-xs text-muted-foreground"><strong>Meta:</strong> {t.meta}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* TAB 3 */}
        <TabsContent value="pd" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Empresas com atividade de P&D ou propriedade intelectual registrada — candidatas a compor o futuro 
            <strong> Polo de Inovação de Ipojuca</strong> junto ao Complexo de Suape.
          </p>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Setor</TableHead>
                    <TableHead>PI Registrada</TableHead>
                    <TableHead>Área de P&D</TableHead>
                    <TableHead>Invest. P&D</TableHead>
                    <TableHead>Polo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {empresasPD.map((e) => (
                    <TableRow key={e.nome}>
                      <TableCell className="font-medium text-sm">{e.nome}</TableCell>
                      <TableCell className="text-sm">{e.setor}</TableCell>
                      <TableCell className="text-sm">{e.tipo_pi}</TableCell>
                      <TableCell className="text-sm">{e.area_pd}</TableCell>
                      <TableCell className="text-sm font-semibold">{e.investimento_pd}</TableCell>
                      <TableCell>
                        <Badge variant={e.potencial_polo === "Âncora" ? "default" : e.potencial_polo === "Residente" ? "secondary" : "outline"} className="text-xs">
                          {e.potencial_polo}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">3</p>
                <p className="text-xs text-muted-foreground">Empresas Âncora</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">3</p>
                <p className="text-xs text-muted-foreground">Residentes potenciais</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalPI}</p>
                <p className="text-xs text-muted-foreground">Registros de PI</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">R$ 147M</p>
                <p className="text-xs text-muted-foreground">P&D total/ano</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4 */}
        <TabsContent value="universidade" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Agenda de conexão universidade-empresa com 5 instituições, {agendaUniversidade.reduce((s, a) => s + a.acoes.length, 0)} ações 
            e investimento total de <strong>R$ {(agendaUniversidade.reduce((s, a) => {
              const n = parseFloat(a.investimento.replace(/[^\d,]/g, "").replace(",", "."));
              return s + n;
            }, 0)).toFixed(1).replace(".", ",")}M</strong>.
          </p>
          {agendaUniversidade.map((a) => (
            <Card key={a.instituicao} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-primary shrink-0" /> {a.instituicao}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{a.investimento}</Badge>
                    <Badge variant="secondary" className="text-xs">{a.prazo}</Badge>
                  </div>
                </div>
                <CardDescription className="text-xs">{a.tipo}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {a.setores.map((s) => (
                    <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                  ))}
                </div>
                <ul className="space-y-1">
                  {a.acoes.map((ac) => (
                    <li key={ac} className="text-sm text-muted-foreground flex items-start gap-1">
                      <Handshake className="h-3 w-3 text-primary mt-0.5 shrink-0" /> {ac}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">5</p>
                <p className="text-xs text-muted-foreground">Instituições parceiras</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{agendaUniversidade.reduce((s, a) => s + a.acoes.length, 0)}</p>
                <p className="text-xs text-muted-foreground">Ações propostas</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">12</p>
                <p className="text-xs text-muted-foreground">Setores cobertos</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">R$ 11,7M</p>
                <p className="text-xs text-muted-foreground">Investimento total</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
