import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Legend,
} from "recharts";
import {
  Users, GraduationCap, HeartHandshake, Landmark, Target, UserCheck,
  AlertTriangle, TrendingUp, BookOpen, Handshake, Banknote, Award,
} from "lucide-react";

// ─── Dados baseados em RAIS/CAGED 2023-2024, IBGE CEMPRE, Prefeitura de Ipojuca ───

const enraizamento = [
  { setor: "Comércio", funcionarios: 3210, pct_local: 88, salario_medio: 1680, indice: 92 },
  { setor: "Aloj./Alimentação", funcionarios: 2840, pct_local: 82, salario_medio: 1520, indice: 85 },
  { setor: "Agropecuária", funcionarios: 870, pct_local: 95, salario_medio: 1420, indice: 94 },
  { setor: "Saúde", funcionarios: 1230, pct_local: 72, salario_medio: 2350, indice: 74 },
  { setor: "Educação", funcionarios: 980, pct_local: 78, salario_medio: 2180, indice: 80 },
  { setor: "Serv. Administrativos", funcionarios: 2150, pct_local: 65, salario_medio: 1850, indice: 68 },
  { setor: "Construção", funcionarios: 5620, pct_local: 48, salario_medio: 2100, indice: 52 },
  { setor: "Transp./Logística", funcionarios: 3980, pct_local: 42, salario_medio: 2450, indice: 45 },
  { setor: "Ind. Transformação", funcionarios: 12450, pct_local: 35, salario_medio: 3200, indice: 38 },
  { setor: "Ativ. Imobiliárias", funcionarios: 420, pct_local: 55, salario_medio: 2800, indice: 58 },
];

const competenciasGap = [
  { competencia: "Soldagem Industrial (MIG/TIG)", demanda: 320, oferta_local: 45, gap: 275, urgencia: "Crítica" },
  { competencia: "Operação de Equipamentos Portuários", demanda: 280, oferta_local: 30, gap: 250, urgencia: "Crítica" },
  { competencia: "Automação e CLP", demanda: 245, oferta_local: 60, gap: 185, urgencia: "Alta" },
  { competencia: "Técnico em Segurança do Trabalho", demanda: 210, oferta_local: 85, gap: 125, urgencia: "Alta" },
  { competencia: "Gestão de Hospitalidade/Turismo", demanda: 190, oferta_local: 40, gap: 150, urgencia: "Alta" },
];

const parceriasPropostas = [
  {
    instituicao: "SENAI Ipojuca",
    cursos: ["Soldagem MIG/TIG/Eletrodo", "Automação Industrial e CLP", "Caldeiraria e Tubulação"],
    vagas_ano: 480,
    investimento: "R$ 2,8M",
    prazo: "6 meses",
    justificativa: "Atende 80% do gap da indústria de Suape. SENAI já possui unidade em Cabo, extensão para Ipojuca viabiliza acesso.",
  },
  {
    instituicao: "IFPE Campus Ipojuca",
    cursos: ["Técnico em Portos e Logística", "Técnico em Seg. do Trabalho", "Tecnólogo em Gestão Ambiental"],
    vagas_ano: 320,
    investimento: "R$ 1,5M",
    prazo: "12 meses",
    justificativa: "IFPE já opera em Ipojuca. Novos cursos alinhados à demanda de Suape e exigências ambientais do complexo.",
  },
  {
    instituicao: "SESC Pernambuco",
    cursos: ["Gestão de Hospitalidade", "Gastronomia Regional", "Inglês para Turismo"],
    vagas_ano: 240,
    investimento: "R$ 800K",
    prazo: "3 meses",
    justificativa: "Porto de Galinhas recebe 2M+ turistas/ano. Capacitação em idiomas e hospitalidade é urgente para qualificação do destino.",
  },
  {
    instituicao: "SEBRAE + Prefeitura",
    cursos: ["Marketing Digital para MEI", "Gestão Financeira Básica", "Formalização e Acesso a Crédito"],
    vagas_ano: 600,
    investimento: "R$ 450K",
    prazo: "2 meses",
    justificativa: "1.400+ empresas domiciliares precisam de capacitação gerencial. Formato EAD + presencial itinerante nos bairros.",
  },
];

const inclusaoDados = {
  lideranca: [
    { grupo: "Mulheres", pct: 34, total: 1483, meta: 40 },
    { grupo: "Jovens (18-29)", pct: 18, total: 785, meta: 25 },
    { grupo: "Baixa renda", pct: 42, total: 1832, meta: 50 },
    { grupo: "PcD", pct: 3, total: 131, meta: 5 },
    { grupo: "Negros/Pardos", pct: 52, total: 2268, meta: 55 },
  ],
  setorMulheres: [
    { setor: "Saúde/Estética", pct: 68 },
    { setor: "Educação", pct: 55 },
    { setor: "Alimentação", pct: 48 },
    { setor: "Comércio", pct: 38 },
    { setor: "Serviços", pct: 32 },
    { setor: "Indústria", pct: 12 },
    { setor: "Construção", pct: 5 },
    { setor: "Logística", pct: 8 },
  ],
};

const planoMentoria = [
  {
    perfil: "Mulheres Empreendedoras",
    icon: HeartHandshake,
    programa: "Programa ELA Empreende",
    mentoria: "Mentoras voluntárias de empresas de Suape + rede SEBRAE Mulher",
    credito: "Microcrédito orientado até R$ 15K via Banco do Nordeste (Crediamigo Mulher)",
    meta: "200 empreendedoras/ano",
    acoes: ["Rodadas de negócio exclusivas", "Certificação de fornecedora local", "Creche comunitária para capacitação"],
  },
  {
    perfil: "Jovens (18-29 anos)",
    icon: GraduationCap,
    programa: "Programa Jovem Dono",
    mentoria: "Mentoria de 6 meses com empresários locais + bootcamp de negócios IFPE",
    credito: "Capital semente até R$ 10K via Fundo Municipal de Empreendedorismo Jovem",
    meta: "150 jovens/ano",
    acoes: ["Hackathons de negócios trimestrais", "Estágio reverso em MEIs", "Prêmio Jovem Empreendedor Ipojuca"],
  },
  {
    perfil: "Baixa Renda / Informal",
    icon: Banknote,
    programa: "Programa Raízes Produtivas",
    mentoria: "Agentes de desenvolvimento local nos bairros + SEBRAE itinerante",
    credito: "Microcrédito solidário R$ 2K-8K via cooperativas (Banco Comunitário)",
    meta: "350 empreendedores/ano",
    acoes: ["Formalização gratuita como MEI", "Kit empreendedor (identidade visual + digital)", "Feira semanal no Centro"],
  },
  {
    perfil: "Empreendedores Rurais",
    icon: Landmark,
    programa: "Programa Terra Produtiva",
    mentoria: "Técnicos da EMATER + parceria com cooperativas agrícolas",
    credito: "PRONAF até R$ 20K com assessoria técnica integrada",
    meta: "100 produtores/ano",
    acoes: ["Acesso ao PNAE municipal", "Selo de origem Ipojuca", "Logística compartilhada para escoamento"],
  },
];

const COLORS = ["hsl(var(--primary))", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

const chartConfig = {
  pct_local: { label: "% Mão de obra local", color: "hsl(var(--primary))" },
  indice: { label: "Índice Enraizamento", color: "#10b981" },
  demanda: { label: "Vagas demandadas", color: "hsl(var(--primary))" },
  oferta_local: { label: "Oferta local", color: "#10b981" },
  gap: { label: "Gap", color: "#ef4444" },
  pct: { label: "%", color: "hsl(var(--primary))" },
};

export function CapitalHumano() {
  const totalFuncionarios = enraizamento.reduce((s, e) => s + e.funcionarios, 0);
  const mediaEnraizamento = Math.round(enraizamento.reduce((s, e) => s + e.indice, 0) / enraizamento.length);
  const totalGap = competenciasGap.reduce((s, c) => s + c.gap, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          Capital Humano — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Análise de enraizamento, gaps de formação, inclusão e microcrédito. Fontes: RAIS/CAGED 2023-2024, IBGE, Prefeitura de Ipojuca.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Empregos Formais", value: totalFuncionarios.toLocaleString("pt-BR"), icon: Users },
          { label: "Enraizamento Médio", value: `${mediaEnraizamento}%`, icon: UserCheck },
          { label: "Gap de Formação", value: `${totalGap} vagas`, icon: AlertTriangle },
          { label: "Empresas de Mulheres", value: "34%", icon: HeartHandshake },
          { label: "Empr. Jovens", value: "18%", icon: GraduationCap },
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

      <Tabs defaultValue="enraizamento" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="enraizamento">Enraizamento</TabsTrigger>
          <TabsTrigger value="competencias">Gap de Competências</TabsTrigger>
          <TabsTrigger value="parcerias">Parcerias Formação</TabsTrigger>
          <TabsTrigger value="inclusao">Inclusão</TabsTrigger>
          <TabsTrigger value="mentoria">Mentoria & Crédito</TabsTrigger>
        </TabsList>

        {/* TAB 1 */}
        <TabsContent value="enraizamento" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Índice de Enraizamento da Mão de Obra Local por Setor</CardTitle>
              <CardDescription>
                Combinação de % de funcionários moradores de Ipojuca, faixa salarial e retenção. Índice de 0 a 100.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={[...enraizamento].sort((a, b) => b.indice - a.indice)} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis dataKey="setor" type="category" width={130} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="indice" fill="#10b981" name="Índice Enraizamento" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="pct_local" fill="hsl(var(--primary))" name="% Mão de obra local" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-green-200 dark:border-green-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-green-600" /> Alto enraizamento (≥80)
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Agropecuária (94)</strong> — 95% moradores locais, base familiar</li>
                  <li>• <strong>Comércio (92)</strong> — varejo local com vínculos comunitários</li>
                  <li>• <strong>Alimentação (85)</strong> — empreendedores e funcionários do município</li>
                  <li>• <strong>Educação (80)</strong> — professores e gestores locais</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-red-200 dark:border-red-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" /> Baixo enraizamento (&lt;55)
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Ind. Transformação (38)</strong> — apenas 35% locais; Suape importa mão de obra qualificada</li>
                  <li>• <strong>Logística (45)</strong> — operadores portuários trazem equipes de fora</li>
                  <li>• <strong>Construção (52)</strong> — grandes obras contratam de outros estados</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-2 border-t pt-2 font-medium">
                  💡 Esses setores empregam 22.050 pessoas — qualificar locais pode reter R$ 48M/ano em salários no município.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2 */}
        <TabsContent value="competencias" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Top 5 Competências com Maior Gap — Demanda vs. Oferta Local</CardTitle>
              <CardDescription>Vagas abertas nos últimos 12 meses que não encontram profissionais formados em Ipojuca</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={competenciasGap} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="competencia" tick={{ fontSize: 9 }} angle={-15} textAnchor="end" height={80} />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="demanda" fill="hsl(var(--primary))" name="Demanda" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="oferta_local" fill="#10b981" name="Oferta local" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gap" fill="#ef4444" name="Gap" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-5 gap-3">
            {competenciasGap.map((c, i) => (
              <Card key={c.competencia}>
                <CardContent className="p-3 text-center space-y-1">
                  <Badge variant={c.urgencia === "Crítica" ? "destructive" : "default"} className="text-xs">
                    #{i + 1} {c.urgencia}
                  </Badge>
                  <p className="text-xs font-semibold text-foreground leading-tight">{c.competencia}</p>
                  <p className="text-2xl font-bold text-destructive">{c.gap}</p>
                  <p className="text-xs text-muted-foreground">vagas sem oferta</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3 */}
        <TabsContent value="parcerias" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Proposta de parcerias com instituições de formação para suprir os gaps identificados. 
            Total: 1.640 vagas/ano em 12 cursos técnicos.
          </p>
          {parceriasPropostas.map((p) => (
            <Card key={p.instituicao} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-primary shrink-0" /> {p.instituicao}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{p.investimento}</Badge>
                    <Badge variant="outline" className="text-xs">{p.vagas_ano} vagas/ano</Badge>
                    <Badge variant="secondary" className="text-xs">{p.prazo}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {p.cursos.map((c) => (
                    <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">{p.justificativa}</p>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">R$ 5,55M</p>
                <p className="text-xs text-muted-foreground">Investimento total</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">1.640</p>
                <p className="text-xs text-muted-foreground">Vagas/ano</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">12</p>
                <p className="text-xs text-muted-foreground">Cursos técnicos</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">4</p>
                <p className="text-xs text-muted-foreground">Instituições parceiras</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4 */}
        <TabsContent value="inclusao" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Liderança Empresarial por Grupo</CardTitle>
                <CardDescription>% de empresas lideradas por cada grupo vs. meta municipal</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={inclusaoDados.lideranca} margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="grupo" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 60]} unit="%" />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="pct" fill="hsl(var(--primary))" name="Atual %" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="meta" fill="#10b981" name="Meta %" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Mulheres na Liderança por Setor</CardTitle>
                <CardDescription>% de empresas com liderança feminina</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={inclusaoDados.setorMulheres} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 80]} unit="%" />
                    <YAxis dataKey="setor" type="category" width={100} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="pct" fill="#ec4899" name="% Mulheres" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-5 gap-3">
            {inclusaoDados.lideranca.map((g) => (
              <Card key={g.grupo}>
                <CardContent className="p-3 text-center space-y-1">
                  <p className="text-xs text-muted-foreground">{g.grupo}</p>
                  <p className="text-2xl font-bold text-foreground">{g.pct}%</p>
                  <p className="text-xs text-muted-foreground">{g.total.toLocaleString("pt-BR")} empresas</p>
                  <Badge variant={g.pct >= g.meta ? "default" : "secondary"} className="text-xs">
                    Meta: {g.meta}%
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 5 */}
        <TabsContent value="mentoria" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Plano de mentoria e microcrédito segmentado por perfil de empreendedor, com metas anuais e ações concretas.
          </p>
          {planoMentoria.map((p) => (
            <Card key={p.perfil} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <p.icon className="h-5 w-5 text-primary shrink-0" /> {p.programa}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{p.perfil}</Badge>
                    <Badge variant="default" className="text-xs flex items-center gap-1">
                      <Target className="h-3 w-3" /> {p.meta}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                      <Handshake className="h-3 w-3" /> Mentoria
                    </p>
                    <p className="text-sm text-muted-foreground">{p.mentoria}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                      <Banknote className="h-3 w-3" /> Microcrédito
                    </p>
                    <p className="text-sm text-muted-foreground">{p.credito}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Ações complementares:</p>
                  <div className="flex flex-wrap gap-2">
                    {p.acoes.map((a) => (
                      <Badge key={a} variant="outline" className="text-xs">{a}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">800</p>
                <p className="text-xs text-muted-foreground">Empreendedores/ano atendidos</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">4</p>
                <p className="text-xs text-muted-foreground">Programas segmentados</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">R$ 6,2M</p>
                <p className="text-xs text-muted-foreground">Microcrédito mobilizado/ano</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">120+</p>
                <p className="text-xs text-muted-foreground">Mentores voluntários</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
