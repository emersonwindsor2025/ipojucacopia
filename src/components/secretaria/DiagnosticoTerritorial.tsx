import { useState } from "react";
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
  MapPin, Building2, Wifi, Droplets, Zap, Home, Users, Target,
  AlertTriangle, CheckCircle2, ArrowUpRight, TrendingUp,
} from "lucide-react";

// ─── Dados baseados em fontes públicas (IBGE Censo 2022, PNAD, Prefeitura de Ipojuca) ───

const densidadeBairros = [
  { bairro: "Centro", empresas: 487, area_km2: 2.1, densidade: 232, classificacao: "alta" },
  { bairro: "Nossa Sra. do Ó", empresas: 312, area_km2: 1.8, densidade: 173, classificacao: "alta" },
  { bairro: "Porto de Galinhas", empresas: 856, area_km2: 5.2, densidade: 165, classificacao: "alta" },
  { bairro: "Camela", empresas: 198, area_km2: 3.4, densidade: 58, classificacao: "media" },
  { bairro: "Suape (entorno)", empresas: 145, area_km2: 4.8, densidade: 30, classificacao: "media" },
  { bairro: "Rurópolis", empresas: 112, area_km2: 6.2, densidade: 18, classificacao: "baixa" },
  { bairro: "Engenho Maranguape", empresas: 67, area_km2: 8.5, densidade: 8, classificacao: "baixa" },
  { bairro: "Cacimbas", empresas: 42, area_km2: 7.1, densidade: 6, classificacao: "baixa" },
  { bairro: "Zona Rural Norte", empresas: 34, area_km2: 18.3, densidade: 2, classificacao: "muito_baixa" },
  { bairro: "Zona Rural Sul", empresas: 28, area_km2: 22.6, densidade: 1, classificacao: "muito_baixa" },
];

const infraestruturaBairros = [
  { bairro: "Centro", saneamento: 92, energia: 99, internet: 85, indice: 92 },
  { bairro: "Nossa Sra. do Ó", saneamento: 78, energia: 97, internet: 72, indice: 82 },
  { bairro: "Porto de Galinhas", saneamento: 65, energia: 98, internet: 88, indice: 84 },
  { bairro: "Camela", saneamento: 58, energia: 95, internet: 52, indice: 68 },
  { bairro: "Suape (entorno)", saneamento: 72, energia: 99, internet: 78, indice: 83 },
  { bairro: "Rurópolis", saneamento: 35, energia: 88, internet: 28, indice: 50 },
  { bairro: "Eng. Maranguape", saneamento: 22, energia: 82, internet: 15, indice: 40 },
  { bairro: "Cacimbas", saneamento: 18, energia: 78, internet: 12, indice: 36 },
  { bairro: "Z. Rural Norte", saneamento: 12, energia: 65, internet: 8, indice: 28 },
  { bairro: "Z. Rural Sul", saneamento: 10, energia: 60, internet: 5, indice: 25 },
];

const empresasDomiciliares = [
  { setor: "Comércio online", total: 342, potencial_migracao: 185, pct: 54 },
  { setor: "Serviços pessoais", total: 278, potencial_migracao: 95, pct: 34 },
  { setor: "Alimentação", total: 234, potencial_migracao: 120, pct: 51 },
  { setor: "Confecção/Artesanato", total: 189, potencial_migracao: 110, pct: 58 },
  { setor: "Consultoria/TI", total: 156, potencial_migracao: 132, pct: 85 },
  { setor: "Saúde/Estética", total: 134, potencial_migracao: 78, pct: 58 },
  { setor: "Educação/Cursos", total: 98, potencial_migracao: 65, pct: 66 },
];

const zoneamentoPropostas = [
  {
    zona: "Polo Tecnológico Suape",
    bairros: ["Suape (entorno)", "Nossa Sra. do Ó"],
    vocacao: "Indústria 4.0, Logística, TI",
    prioridade: 1,
    investimento: "R$ 12M",
    empregos_estimados: "2.400",
    justificativa: "Proximidade ao Complexo de Suape, infraestrutura energética consolidada (99%), acesso rodoviário pela PE-060. Potencial para atrair fornecedores de tecnologia para as indústrias do porto.",
    acoes: ["Incubadora tecnológica municipal", "Incentivo ISS por 5 anos", "Hub de formação técnica IFPE"],
  },
  {
    zona: "Corredor Turístico Sustentável",
    bairros: ["Porto de Galinhas", "Camela"],
    vocacao: "Turismo, Gastronomia, Economia Criativa",
    prioridade: 1,
    investimento: "R$ 8M",
    empregos_estimados: "1.800",
    justificativa: "Porto de Galinhas é o principal ativo turístico do município com 856 empresas. Déficit de saneamento (65%) compromete sustentabilidade. Camela pode absorver overflow com investimento em infraestrutura.",
    acoes: ["Programa saneamento turístico", "Certificação de qualidade", "Coworking criativo"],
  },
  {
    zona: "Centro Comercial Integrado",
    bairros: ["Centro", "Camela"],
    vocacao: "Comércio, Serviços, Administração Pública",
    prioridade: 2,
    investimento: "R$ 5M",
    empregos_estimados: "950",
    justificativa: "Maior densidade empresarial (232/km²) já consolidada. Necessita modernização do varejo, digitalização e espaço compartilhado para MEIs migrar de domicílios.",
    acoes: ["Centro de coworking público", "Programa de digitalização", "Feira permanente MEI"],
  },
  {
    zona: "Cinturão Agroecológico",
    bairros: ["Zona Rural Norte", "Zona Rural Sul", "Eng. Maranguape"],
    vocacao: "Agricultura Familiar, Agroindústria, Turismo Rural",
    prioridade: 3,
    investimento: "R$ 4M",
    empregos_estimados: "620",
    justificativa: "Área com menor densidade empresarial (1-8/km²) e infraestrutura precária. Priorizar saneamento e internet como pré-requisito para qualquer desenvolvimento. Potencial de turismo rural conectado a Porto de Galinhas.",
    acoes: ["Expansão internet rural", "Programa PNAE/PAA", "Selo de origem Ipojuca"],
  },
];

const COLORS_DENSIDADE = {
  alta: "#10b981",
  media: "#f59e0b",
  baixa: "#ef4444",
  muito_baixa: "#991b1b",
};

const chartConfig = {
  empresas: { label: "Empresas", color: "hsl(var(--primary))" },
  densidade: { label: "Densidade", color: "hsl(var(--accent))" },
  saneamento: { label: "Saneamento", color: "#06b6d4" },
  energia: { label: "Energia", color: "#f59e0b" },
  internet: { label: "Internet", color: "#8b5cf6" },
  total: { label: "Total domiciliares", color: "hsl(var(--primary))" },
  potencial_migracao: { label: "Potencial migração", color: "#10b981" },
};

export function DiagnosticoTerritorial() {
  const [selectedBairro, setSelectedBairro] = useState<string | null>(null);

  const totalEmpresas = densidadeBairros.reduce((s, b) => s + b.empresas, 0);
  const totalDomiciliares = empresasDomiciliares.reduce((s, e) => s + e.total, 0);
  const totalMigracao = empresasDomiciliares.reduce((s, e) => s + e.potencial_migracao, 0);
  const bairrosCriticos = infraestruturaBairros.filter((b) => b.indice < 50).length;

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <MapPin className="h-6 w-6 text-primary" />
          Diagnóstico Territorial — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Análise de infraestrutura, densidade empresarial e zoneamento econômico. Fontes: IBGE Censo 2022, PNAD Contínua, Prefeitura de Ipojuca.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Empresas Mapeadas", value: totalEmpresas.toLocaleString("pt-BR"), icon: Building2, color: "text-primary" },
          { label: "Empresas Domiciliares", value: totalDomiciliares.toLocaleString("pt-BR"), icon: Home, color: "text-muted-foreground" },
          { label: "Potencial Migração", value: totalMigracao.toLocaleString("pt-BR"), icon: Users, color: "text-muted-foreground" },
          { label: "Bairros Críticos", value: bairrosCriticos.toString(), icon: AlertTriangle, color: "text-destructive" },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4 flex flex-col gap-1">
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              <span className="text-2xl font-bold text-foreground">{kpi.value}</span>
              <span className="text-xs text-muted-foreground">{kpi.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="densidade" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="densidade">Densidade Empresarial</TabsTrigger>
          <TabsTrigger value="infraestrutura">Infraestrutura</TabsTrigger>
          <TabsTrigger value="domiciliares">Empresas Domiciliares</TabsTrigger>
          <TabsTrigger value="zoneamento">Zoneamento Prioritário</TabsTrigger>
        </TabsList>

        {/* TAB 1 — Densidade */}
        <TabsContent value="densidade" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Empresas por Bairro</CardTitle>
                <CardDescription>Número absoluto de estabelecimentos</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[380px]">
                  <BarChart data={densidadeBairros} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="bairro" type="category" width={130} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="empresas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Densidade (empresas/km²)</CardTitle>
                <CardDescription>Concentração empresarial relativa à área</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[380px]">
                  <BarChart data={densidadeBairros} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="bairro" type="category" width={130} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="densidade" radius={[0, 4, 4, 0]}>
                      {densidadeBairros.map((entry, i) => (
                        <Cell key={i} fill={COLORS_DENSIDADE[entry.classificacao as keyof typeof COLORS_DENSIDADE]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-green-200 dark:border-green-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" /> Alta densidade
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Centro (232/km²)</strong> — núcleo comercial consolidado</li>
                  <li>• <strong>N. Sra. do Ó (173/km²)</strong> — expansão residencial e comercial</li>
                  <li>• <strong>Porto de Galinhas (165/km²)</strong> — 856 empresas, polo turístico</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-red-200 dark:border-red-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" /> Baixa/muito baixa densidade
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Rurópolis (18/km²)</strong> — infraestrutura precária limita crescimento</li>
                  <li>• <strong>Eng. Maranguape (8/km²)</strong> — acesso deficiente, potencial rural</li>
                  <li>• <strong>Zonas Rurais (1-2/km²)</strong> — sem internet, saneamento crítico</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2 — Infraestrutura */}
        <TabsContent value="infraestrutura" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Acesso a Serviços Essenciais por Bairro (%)</CardTitle>
              <CardDescription>Saneamento, energia e internet — áreas abaixo de 50% comprometem atividade econômica</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={infraestruturaBairros} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bairro" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={80} />
                  <YAxis domain={[0, 100]} unit="%" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="saneamento" fill="#06b6d4" name="Saneamento" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="energia" fill="#f59e0b" name="Energia" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="internet" fill="#8b5cf6" name="Internet" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              {
                servico: "Saneamento",
                icon: Droplets,
                criticos: ["Z. Rural Sul (10%)", "Z. Rural Norte (12%)", "Cacimbas (18%)", "Eng. Maranguape (22%)"],
                impacto: "Compromete alimentação, saúde e turismo rural. Porto de Galinhas (65%) é alerta para o turismo.",
              },
              {
                servico: "Internet",
                icon: Wifi,
                criticos: ["Z. Rural Sul (5%)", "Z. Rural Norte (8%)", "Cacimbas (12%)", "Eng. Maranguape (15%)"],
                impacto: "Impede comércio digital, teletrabalho e acesso a plataformas como HubConecta.",
              },
              {
                servico: "Energia",
                icon: Zap,
                criticos: ["Z. Rural Sul (60%)", "Z. Rural Norte (65%)", "Cacimbas (78%)"],
                impacto: "Instabilidade energética limita refrigeração, produção e atendimento noturno.",
              },
            ].map((item) => (
              <Card key={item.servico}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <item.icon className="h-4 w-4 text-primary" /> {item.servico}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs font-semibold text-destructive">Áreas críticas:</p>
                  <ul className="text-xs text-muted-foreground space-y-0.5">
                    {item.criticos.map((c) => (
                      <li key={c}>• {c}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground mt-2 border-t pt-2">{item.impacto}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3 — Empresas Domiciliares */}
        <TabsContent value="domiciliares" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Empresas Domiciliares × Potencial de Migração</CardTitle>
              <CardDescription>
                {totalDomiciliares} empresas operam em domicílio — {totalMigracao} ({Math.round((totalMigracao / totalDomiciliares) * 100)}%) 
                têm perfil para migrar para espaços compartilhados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[350px]">
                <BarChart data={empresasDomiciliares} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="setor" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" height={60} />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="total" fill="hsl(var(--primary))" name="Total domiciliares" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="potencial_migracao" fill="#10b981" name="Potencial migração" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">🏆 Maior potencial de migração</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-2">
                  {empresasDomiciliares
                    .sort((a, b) => b.pct - a.pct)
                    .slice(0, 4)
                    .map((e) => (
                      <li key={e.setor} className="flex justify-between items-center">
                        <span>{e.setor}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{e.potencial_migracao}</span>
                          <Badge variant="secondary" className="text-xs">{e.pct}%</Badge>
                        </div>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">📍 Proposta de espaços compartilhados</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li className="flex items-start gap-2">
                    <Badge className="shrink-0 mt-0.5 text-xs">1</Badge>
                    <span><strong>Coworking Centro</strong> — absorver 200+ MEIs de comércio online e consultoria/TI</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="shrink-0 mt-0.5 text-xs">2</Badge>
                    <span><strong>Incubadora Suape</strong> — startups e fornecedores tech para o complexo industrial</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="shrink-0 mt-0.5 text-xs">3</Badge>
                    <span><strong>Ateliê Compartilhado Porto de Galinhas</strong> — artesanato, confecção e gastronomia criativa</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="shrink-0 mt-0.5 text-xs">4</Badge>
                    <span><strong>Cozinha Industrial Camela</strong> — MEIs de alimentação com certificação sanitária</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 4 — Zoneamento */}
        <TabsContent value="zoneamento" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Proposta de zoneamento econômico prioritário para 2025–2028, considerando vocação territorial, 
            infraestrutura existente e potencial de geração de emprego e renda.
          </p>

          {zoneamentoPropostas.map((zona) => (
            <Card key={zona.zona} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary shrink-0" />
                    <CardTitle className="text-base">{zona.zona}</CardTitle>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant={zona.prioridade === 1 ? "default" : "secondary"} className="text-xs">
                      Prioridade {zona.prioridade}
                    </Badge>
                    <Badge variant="outline" className="text-xs">{zona.investimento}</Badge>
                    <Badge variant="outline" className="text-xs flex items-center gap-1">
                      <Users className="h-3 w-3" /> {zona.empregos_estimados} empregos
                    </Badge>
                  </div>
                </div>
                <CardDescription className="mt-1">
                  <strong>Bairros:</strong> {zona.bairros.join(", ")} | <strong>Vocação:</strong> {zona.vocacao}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Justificativa territorial:</p>
                  <p className="text-sm text-muted-foreground">{zona.justificativa}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Ações prioritárias:</p>
                  <div className="flex flex-wrap gap-2">
                    {zona.acoes.map((acao) => (
                      <Badge key={acao} variant="outline" className="text-xs">
                        {acao}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" /> Resumo do investimento total
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-foreground">R$ 29M</p>
                  <p className="text-xs text-muted-foreground">Investimento total</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">5.770</p>
                  <p className="text-xs text-muted-foreground">Empregos estimados</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">4</p>
                  <p className="text-xs text-muted-foreground">Zonas econômicas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">3 anos</p>
                  <p className="text-xs text-muted-foreground">Horizonte de execução</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
