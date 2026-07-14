import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell,
  ResponsiveContainer, LineChart, Line, Legend, Tooltip,
} from "recharts";
import {
  Factory, Building2, TrendingUp, Landmark, Users, ShieldCheck, Lightbulb, ArrowUpRight
} from "lucide-react";

// ─── Dados baseados em fontes públicas (IBGE CEMPRE, RAIS, Prefeitura de Ipojuca) ───

const setoresPorEmpresas = [
  { setor: "Comércio", empresas: 1842, empregos: 3210 },
  { setor: "Ind. Transformação", empresas: 312, empregos: 12450 },
  { setor: "Aloj./Alimentação", empresas: 987, empregos: 2840 },
  { setor: "Construção", empresas: 278, empregos: 5620 },
  { setor: "Transp./Logística", empresas: 245, empregos: 3980 },
  { setor: "Serv. Administrativos", empresas: 198, empregos: 2150 },
  { setor: "Saúde/Serv. Sociais", empresas: 156, empregos: 1230 },
  { setor: "Educação", empresas: 134, empregos: 980 },
  { setor: "Agropecuária", empresas: 112, empregos: 870 },
  { setor: "Ativ. Imobiliárias", empresas: 98, empregos: 420 },
];

const sobrevivenciaPorPorte = [
  { ano: "2020", MEI: 62, Micro: 71, Pequena: 78, Media: 88, Grande: 95 },
  { ano: "2021", MEI: 58, Micro: 68, Pequena: 76, Media: 86, Grande: 94 },
  { ano: "2022", MEI: 55, Micro: 65, Pequena: 74, Media: 85, Grande: 93 },
  { ano: "2023", MEI: 60, Micro: 69, Pequena: 77, Media: 87, Grande: 95 },
  { ano: "2024", MEI: 63, Micro: 72, Pequena: 79, Media: 89, Grande: 96 },
];

const capitalPorSetor = [
  { setor: "Ind. Transformação", local: 28, externo: 72 },
  { setor: "Construção", local: 35, externo: 65 },
  { setor: "Comércio", local: 82, externo: 18 },
  { setor: "Aloj./Alimentação", local: 91, externo: 9 },
  { setor: "Transp./Logística", local: 42, externo: 58 },
  { setor: "Serv. Administrativos", local: 65, externo: 35 },
  { setor: "Saúde", local: 74, externo: 26 },
  { setor: "Educação", local: 88, externo: 12 },
  { setor: "Agropecuária", local: 85, externo: 15 },
  { setor: "Ativ. Imobiliárias", local: 55, externo: 45 },
];

const recomendacoes = [
  {
    porte: "MEI",
    setor: "Comércio / Alimentação",
    icon: Lightbulb,
    titulo: "Programa de formalização e capacitação MEI",
    descricao: "Criar programa itinerante com SEBRAE para orientação fiscal, marketing digital e acesso a microcrédito. Foco em reduzir a mortalidade nos 2 primeiros anos.",
    impacto: "Alto",
  },
  {
    porte: "Micro / Pequena",
    setor: "Turismo & Hospitalidade",
    icon: Building2,
    titulo: "Polo de turismo qualificado em Porto de Galinhas",
    descricao: "Programa de certificação de qualidade para pousadas e restaurantes, com incentivo fiscal para reformas e capacitação em idiomas. Vincular ao cadastro do HubConecta.",
    impacto: "Alto",
  },
  {
    porte: "Média / Grande",
    setor: "Indústria / Logística",
    icon: Factory,
    titulo: "Incentivos para fornecedores locais de Suape",
    descricao: "Criar programa 'Compre de Ipojuca' vinculando grandes indústrias de Suape a fornecedores locais. Reduzir ISS por 3 anos para empresas que comprovem 30%+ de compras locais.",
    impacto: "Muito Alto",
  },
  {
    porte: "Todos",
    setor: "Transversal",
    icon: Users,
    titulo: "Hub de formação técnica alinhado à demanda",
    descricao: "Mapear as 20 ocupações mais demandadas via CAGED e direcionar cursos do IFPE Ipojuca e SENAI para essas áreas. Integrar com o pipeline de candidatos do HubConecta.",
    impacto: "Muito Alto",
  },
  {
    porte: "Micro / Pequena",
    setor: "Construção Civil",
    icon: TrendingUp,
    titulo: "Linha de crédito emergencial para MPEs da construção",
    descricao: "Parceria com bancos de desenvolvimento para crédito com taxas reduzidas destinado a construtoras locais, priorizando as que empregam mão de obra do município.",
    impacto: "Médio",
  },
  {
    porte: "MEI / Micro",
    setor: "Agropecuária",
    icon: Landmark,
    titulo: "Programa de agricultura familiar conectada",
    descricao: "Facilitar acesso ao PNAE e PAA municipal, conectando produtores rurais às escolas e restaurantes industriais de Suape via plataforma digital.",
    impacto: "Alto",
  },
];

const COLORS = [
  "hsl(var(--primary))", "hsl(var(--accent))", "#10b981", "#f59e0b",
  "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899", "#84cc16", "#f97316",
];

const chartConfig = {
  empresas: { label: "Empresas", color: "hsl(var(--primary))" },
  empregos: { label: "Empregos", color: "hsl(var(--accent))" },
  local: { label: "Capital Local", color: "#10b981" },
  externo: { label: "Capital Externo", color: "#f59e0b" },
  MEI: { label: "MEI", color: "#ef4444" },
  Micro: { label: "Micro", color: "#f59e0b" },
  Pequena: { label: "Pequena", color: "#8b5cf6" },
  Media: { label: "Média", color: "#06b6d4" },
  Grande: { label: "Grande", color: "#10b981" },
};

export function InteligenciaEconomica() {
  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-primary" />
          Inteligência Econômica — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Análise setorial baseada em dados públicos (IBGE CEMPRE, RAIS/CAGED 2020-2024, Prefeitura de Ipojuca). 
          População: 106,5 mil | Empregos formais: 37,3 mil | PIB: R$ 18 bi
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total de Empresas", value: "4.362", icon: Building2, delta: "+8,2%" },
          { label: "Empregos Formais", value: "37.300", icon: Users, delta: "+5,1%" },
          { label: "PIB Municipal", value: "R$ 18 bi", icon: Landmark, delta: "+3,4%" },
          { label: "Taxa Sobrevivência", value: "68%", icon: ShieldCheck, delta: "+2pp" },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <kpi.icon className="h-4 w-4 text-muted-foreground" />
                <Badge variant="secondary" className="text-xs flex items-center gap-0.5">
                  <ArrowUpRight className="h-3 w-3" /> {kpi.delta}
                </Badge>
              </div>
              <span className="text-2xl font-bold text-foreground">{kpi.value}</span>
              <span className="text-xs text-muted-foreground">{kpi.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="setores" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="setores">Setores</TabsTrigger>
          <TabsTrigger value="sobrevivencia">Sobrevivência</TabsTrigger>
          <TabsTrigger value="capital">Capital Local vs Externo</TabsTrigger>
          <TabsTrigger value="politicas">Políticas Públicas</TabsTrigger>
        </TabsList>

        {/* TAB 1 — Top 10 setores */}
        <TabsContent value="setores" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Por Número de Empresas</CardTitle>
                <CardDescription>Top 10 setores CNAE em Ipojuca</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[350px]">
                  <BarChart data={setoresPorEmpresas} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="setor" type="category" width={120} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="empresas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Por Geração de Empregos</CardTitle>
                <CardDescription>Empregos formais por setor (RAIS)</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[350px]">
                  <BarChart data={[...setoresPorEmpresas].sort((a, b) => b.empregos - a.empregos)} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="setor" type="category" width={120} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="empregos" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Comparativo: Empresas × Empregos</CardTitle>
              <CardDescription>Setores intensivos em emprego vs. fragmentados</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={setoresPorEmpresas} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="setor" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={80} />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="empresas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="empregos" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2 — Sobrevivência */}
        <TabsContent value="sobrevivencia" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Taxa de Sobrevivência por Porte (2020–2024)</CardTitle>
              <CardDescription>Percentual de empresas ativas após 2 anos, por porte — Fonte: IBGE Demografia das Empresas</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[350px]">
                <LineChart data={sobrevivenciaPorPorte}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="ano" />
                  <YAxis domain={[50, 100]} unit="%" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Line type="monotone" dataKey="MEI" stroke="#ef4444" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="Micro" stroke="#f59e0b" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="Pequena" stroke="#8b5cf6" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="Media" stroke="#06b6d4" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="Grande" stroke="#10b981" strokeWidth={2} dot />
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { porte: "MEI", taxa: "63%", tendencia: "↑ melhorando", cor: "text-green-600" },
              { porte: "Micro", taxa: "72%", tendencia: "↑ estável", cor: "text-yellow-600" },
              { porte: "Pequena+", taxa: "79-96%", tendencia: "↑ sólido", cor: "text-green-600" },
            ].map((item) => (
              <Card key={item.porte}>
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">{item.porte}</p>
                  <p className="text-3xl font-bold text-foreground">{item.taxa}</p>
                  <p className={`text-xs font-medium ${item.cor}`}>{item.tendencia}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3 — Capital */}
        <TabsContent value="capital" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Capital Local vs. Externo por Setor</CardTitle>
              <CardDescription>Percentual de empresas com origem do capital local (Ipojuca/PE) versus externo (outros estados/internacional)</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={capitalPorSetor} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis dataKey="setor" type="category" width={130} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="local" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} name="Capital Local" />
                  <Bar dataKey="externo" stackId="a" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Capital Externo" />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-green-200 bg-green-50/30 dark:bg-green-950/20 dark:border-green-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2">🟢 Setores com forte presença local</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Alimentação (91%)</strong> — base empreendedora local sólida</li>
                  <li>• <strong>Educação (88%)</strong> — instituições e escolas do município</li>
                  <li>• <strong>Agropecuária (85%)</strong> — produtores familiares</li>
                  <li>• <strong>Comércio (82%)</strong> — varejo local predominante</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/20 dark:border-yellow-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2">🟡 Setores com forte capital externo</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Ind. Transformação (72%)</strong> — plantas industriais de Suape</li>
                  <li>• <strong>Construção (65%)</strong> — grandes construtoras nacionais</li>
                  <li>• <strong>Logística (58%)</strong> — operadores portuários</li>
                  <li>• <strong>Imobiliário (45%)</strong> — incorporadoras externas</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 4 — Políticas Públicas */}
        <TabsContent value="politicas" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Recomendações diferenciadas por porte e setor para fortalecer o ecossistema produtivo de Ipojuca, 
            considerando o contexto do Complexo Industrial de Suape e o potencial turístico de Porto de Galinhas.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            {recomendacoes.map((rec, i) => (
              <Card key={i} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <rec.icon className="h-5 w-5 text-primary shrink-0" />
                      <CardTitle className="text-sm">{rec.titulo}</CardTitle>
                    </div>
                    <Badge variant={rec.impacto === "Muito Alto" ? "default" : "secondary"} className="shrink-0 text-xs">
                      {rec.impacto}
                    </Badge>
                  </div>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">{rec.porte}</Badge>
                    <Badge variant="outline" className="text-xs">{rec.setor}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{rec.descricao}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
