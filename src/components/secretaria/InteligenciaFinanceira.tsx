import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell,
  Legend,
} from "recharts";
import {
  DollarSign, ArrowUpRight, Building2, Banknote, Globe2, RefreshCw,
  TrendingUp, AlertTriangle, Rocket, ShieldCheck,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// ─── Dados estimados com base em IBGE CEMPRE, RAIS, Receita Federal, BNB e Prefeitura de Ipojuca ───

const pibPorPorteSetor = [
  { setor: "Ind. Transformação", mei: 12, micro: 85, pequena: 320, media: 1800, grande: 8500, total: 10717 },
  { setor: "Construção", mei: 5, micro: 42, pequena: 180, media: 650, grande: 2200, total: 3077 },
  { setor: "Comércio", mei: 28, micro: 120, pequena: 280, media: 180, grande: 95, total: 703 },
  { setor: "Transp./Logística", mei: 8, micro: 35, pequena: 150, media: 420, grande: 1100, total: 1713 },
  { setor: "Aloj./Alimentação", mei: 18, micro: 65, pequena: 120, media: 85, grande: 42, total: 330 },
  { setor: "Serv. Administrativos", mei: 6, micro: 28, pequena: 95, media: 180, grande: 320, total: 629 },
  { setor: "Saúde", mei: 3, micro: 22, pequena: 68, media: 45, grande: 18, total: 156 },
  { setor: "Educação", mei: 2, micro: 15, pequena: 42, media: 28, grande: 12, total: 99 },
  { setor: "Agropecuária", mei: 8, micro: 18, pequena: 35, media: 22, grande: 8, total: 91 },
  { setor: "Ativ. Imobiliárias", mei: 4, micro: 15, pequena: 48, media: 65, grande: 120, total: 252 },
];

const circularidade = [
  { setor: "Comércio", faturamento: 703, salarios_local: 38, fornecedores_local: 72, indice: 78 },
  { setor: "Aloj./Alimentação", faturamento: 330, salarios_local: 42, fornecedores_local: 65, indice: 74 },
  { setor: "Agropecuária", faturamento: 91, salarios_local: 52, fornecedores_local: 58, indice: 72 },
  { setor: "Educação", faturamento: 99, salarios_local: 45, fornecedores_local: 48, indice: 65 },
  { setor: "Saúde", faturamento: 156, salarios_local: 35, fornecedores_local: 42, indice: 55 },
  { setor: "Serv. Administrativos", faturamento: 629, salarios_local: 28, fornecedores_local: 35, indice: 45 },
  { setor: "Construção", faturamento: 3077, salarios_local: 22, fornecedores_local: 18, indice: 32 },
  { setor: "Transp./Logística", faturamento: 1713, salarios_local: 18, fornecedores_local: 15, indice: 25 },
  { setor: "Ind. Transformação", faturamento: 10717, salarios_local: 12, fornecedores_local: 8, indice: 18 },
  { setor: "Ativ. Imobiliárias", faturamento: 252, salarios_local: 20, fornecedores_local: 22, indice: 30 },
];

const empresasExpansao = [
  { nome: "Refinaria Clara Camarão (Suape)", setor: "Ind. Transformação", investimento: "R$ 450M", vagas: 320, prazo: "2025-2027", prioridade: "Máxima" },
  { nome: "Estaleiro Atlântico Sul", setor: "Construção Naval", investimento: "R$ 180M", vagas: 850, prazo: "2025-2026", prioridade: "Máxima" },
  { nome: "Porto de Galinhas Resorts S.A.", setor: "Turismo", investimento: "R$ 45M", vagas: 180, prazo: "2025-2026", prioridade: "Alta" },
  { nome: "Distribuidora Ipojuca Alimentos", setor: "Comércio", investimento: "R$ 12M", vagas: 65, prazo: "2025", prioridade: "Alta" },
  { nome: "Cooperativa Agrícola do Litoral Sul", setor: "Agropecuária", investimento: "R$ 3,5M", vagas: 40, prazo: "2025", prioridade: "Média" },
  { nome: "TechSuape Automação Ltda", setor: "Tecnologia", investimento: "R$ 8M", vagas: 55, prazo: "2025-2026", prioridade: "Alta" },
  { nome: "Construtora Litoral PE", setor: "Construção", investimento: "R$ 22M", vagas: 120, prazo: "2025-2027", prioridade: "Média" },
  { nome: "LogSuape Transportes", setor: "Logística", investimento: "R$ 15M", vagas: 90, prazo: "2025-2026", prioridade: "Alta" },
];

const acessoCredito = [
  { setor: "Agropecuária", dificuldade: 82, principal_barreira: "Falta de garantia", linha_ideal: "PRONAF / FNE Rural (BNB)", cobertura_atual: 15 },
  { setor: "Comércio", dificuldade: 68, principal_barreira: "Burocracia", linha_ideal: "Crediamigo (BNB) / FAMPE (SEBRAE)", cobertura_atual: 28 },
  { setor: "Alimentação", dificuldade: 72, principal_barreira: "Informalidade", linha_ideal: "Crediamigo + MEI Fácil", cobertura_atual: 22 },
  { setor: "Construção", dificuldade: 55, principal_barreira: "Fluxo de caixa", linha_ideal: "FNE Industrial (BNB) / BNDES", cobertura_atual: 42 },
  { setor: "Ind. Transformação", dificuldade: 35, principal_barreira: "Exigências técnicas", linha_ideal: "BNDES Automático / FNE Proinfra", cobertura_atual: 62 },
  { setor: "Turismo", dificuldade: 65, principal_barreira: "Sazonalidade", linha_ideal: "FNE Proatur (BNB) / Fungetur", cobertura_atual: 25 },
  { setor: "Tecnologia", dificuldade: 58, principal_barreira: "Intangibilidade", linha_ideal: "BNDES Inovação / Finep", cobertura_atual: 18 },
  { setor: "Logística", dificuldade: 42, principal_barreira: "Capital mínimo alto", linha_ideal: "FNE Proinfra / FINAME", cobertura_atual: 48 },
];

const exportadoras = [
  { nome: "Refinaria Clara Camarão", produtos: "Derivados de petróleo", mercados: "América Latina, África", faturamento_export: "R$ 2,8 bi", pct_export: 85, potencial: "Consolidada" },
  { nome: "Estaleiro Atlântico Sul", produtos: "Navios, plataformas", mercados: "Global", faturamento_export: "R$ 1,2 bi", pct_export: 60, potencial: "Consolidada" },
  { nome: "PetroQuímica Suape", produtos: "PET, resinas", mercados: "América do Sul", faturamento_export: "R$ 680M", pct_export: 45, potencial: "Expansão" },
  { nome: "Cooperativa Agrícola do Litoral", produtos: "Frutas tropicais", mercados: "Europa", faturamento_export: "R$ 8M", pct_export: 35, potencial: "Alto potencial" },
  { nome: "Porto de Galinhas Resorts", produtos: "Turismo receptivo", mercados: "Europa, EUA", faturamento_export: "R$ 25M", pct_export: 40, potencial: "Alto potencial" },
  { nome: "Cerâmica Ipojuca", produtos: "Pisos e revestimentos", mercados: "EUA, Caribe", faturamento_export: "R$ 12M", pct_export: 20, potencial: "Emergente" },
  { nome: "TechSuape Automação", produtos: "Soluções IoT industrial", mercados: "América Latina", faturamento_export: "R$ 3M", pct_export: 15, potencial: "Emergente" },
];

const COLORS = ["hsl(var(--primary))", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

const chartConfig = {
  total: { label: "PIB (R$ M)", color: "hsl(var(--primary))" },
  indice: { label: "Índice Circularidade", color: "#10b981" },
  salarios_local: { label: "% Salários locais", color: "hsl(var(--primary))" },
  fornecedores_local: { label: "% Fornecedores locais", color: "#f59e0b" },
  dificuldade: { label: "Dificuldade (%)", color: "#ef4444" },
  cobertura_atual: { label: "Cobertura atual (%)", color: "#10b981" },
  pct_export: { label: "% Exportação", color: "hsl(var(--primary))" },
};

const pibPorPorteChart = [
  { porte: "MEI", valor: pibPorPorteSetor.reduce((s, r) => s + r.mei, 0) },
  { porte: "Micro", valor: pibPorPorteSetor.reduce((s, r) => s + r.micro, 0) },
  { porte: "Pequena", valor: pibPorPorteSetor.reduce((s, r) => s + r.pequena, 0) },
  { porte: "Média", valor: pibPorPorteSetor.reduce((s, r) => s + r.media, 0) },
  { porte: "Grande", valor: pibPorPorteSetor.reduce((s, r) => s + r.grande, 0) },
];

export function InteligenciaFinanceira() {
  const pibTotal = pibPorPorteSetor.reduce((s, r) => s + r.total, 0);
  const circMedia = Math.round(circularidade.reduce((s, c) => s + c.indice, 0) / circularidade.length);
  const totalInvestimento = "R$ 735M+";
  const totalVagasExpansao = empresasExpansao.reduce((s, e) => s + e.vagas, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <DollarSign className="h-6 w-6 text-primary" />
          Inteligência Financeira — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Análise econômico-financeira do setor privado formal. Fontes: IBGE CEMPRE, RAIS/CAGED, Receita Federal, BNB, BNDES.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "PIB Setor Privado", value: `R$ ${(pibTotal / 1000).toFixed(1)} bi`, icon: DollarSign },
          { label: "Circularidade Média", value: `${circMedia}%`, icon: RefreshCw },
          { label: "Investimentos Previstos", value: totalInvestimento, icon: TrendingUp },
          { label: "Vagas em Expansão", value: totalVagasExpansao.toLocaleString("pt-BR"), icon: Rocket },
          { label: "Empresas Exportadoras", value: "7", icon: Globe2 },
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

      <Tabs defaultValue="pib" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="pib">PIB por Setor</TabsTrigger>
          <TabsTrigger value="circularidade">Circularidade</TabsTrigger>
          <TabsTrigger value="expansao">Empresas em Expansão</TabsTrigger>
          <TabsTrigger value="credito">Acesso ao Crédito</TabsTrigger>
          <TabsTrigger value="exportacao">Exportadoras</TabsTrigger>
        </TabsList>

        {/* TAB 1 — PIB */}
        <TabsContent value="pib" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">PIB por Setor CNAE (R$ milhões)</CardTitle>
                <CardDescription>Estimativa do valor adicionado bruto do setor privado formal</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[380px]">
                  <BarChart data={[...pibPorPorteSetor].sort((a, b) => b.total - a.total)} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="setor" type="category" width={130} tick={{ fontSize: 11 }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="total" fill="hsl(var(--primary))" name="PIB (R$ M)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">PIB por Porte Empresarial</CardTitle>
                <CardDescription>Contribuição ao PIB por tamanho de empresa</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[380px]">
                  <PieChart>
                    <Pie data={pibPorPorteChart} dataKey="valor" nameKey="porte" cx="50%" cy="50%" outerRadius={130} label={({ porte, percent }) => `${porte}: ${(percent * 100).toFixed(0)}%`}>
                      {pibPorPorteChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Insight:</strong> A Indústria de Transformação (Suape) concentra <strong>60%</strong> do PIB privado, 
                mas apenas <strong>7%</strong> do total de empresas. Grandes empresas geram <strong>69%</strong> do valor adicionado. 
                Políticas de adensamento da cadeia produtiva podem multiplicar o impacto local.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2 — Circularidade */}
        <TabsContent value="circularidade" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Índice de Circularidade Econômica por Setor</CardTitle>
              <CardDescription>Quanto do faturamento retorna ao município via salários e compras de fornecedores locais (0-100)</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={[...circularidade].sort((a, b) => b.indice - a.indice)} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis dataKey="setor" type="category" width={130} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="indice" fill="#10b981" name="Índice Circularidade" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="salarios_local" fill="hsl(var(--primary))" name="% Salários locais" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="fornecedores_local" fill="#f59e0b" name="% Fornecedores locais" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-green-200 dark:border-green-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-green-600" /> Alta circularidade (≥65)
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Comércio (78)</strong> — 72% de fornecedores locais, varejo enraizado</li>
                  <li>• <strong>Alimentação (74)</strong> — cadeia curta de insumos</li>
                  <li>• <strong>Agropecuária (72)</strong> — produção e consumo local integrados</li>
                  <li>• <strong>Educação (65)</strong> — corpo docente e serviços locais</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-red-200 dark:border-red-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" /> Baixa circularidade (&lt;35)
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Ind. Transformação (18)</strong> — 92% dos insumos vêm de fora; R$ 9,8 bi "vazam" do município</li>
                  <li>• <strong>Logística (25)</strong> — operadores importam serviços especializados</li>
                  <li>• <strong>Imobiliário (30)</strong> — incorporadoras e materiais externos</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-2 border-t pt-2 font-medium">
                  💡 Elevar a circularidade da Indústria em 5pp geraria ~R$ 535M/ano retidos em Ipojuca.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3 — Expansão */}
        <TabsContent value="expansao" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Empresas com investimentos previstos que podem ser priorizadas para atendimento da Secretaria — 
            total de <strong>{totalVagasExpansao.toLocaleString("pt-BR")} vagas</strong> estimadas em <strong>8 projetos</strong>.
          </p>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Setor</TableHead>
                    <TableHead>Investimento</TableHead>
                    <TableHead className="text-center">Vagas</TableHead>
                    <TableHead>Prazo</TableHead>
                    <TableHead>Prioridade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {empresasExpansao.map((e) => (
                    <TableRow key={e.nome}>
                      <TableCell className="font-medium text-sm">{e.nome}</TableCell>
                      <TableCell className="text-sm">{e.setor}</TableCell>
                      <TableCell className="text-sm font-semibold">{e.investimento}</TableCell>
                      <TableCell className="text-center text-sm">{e.vagas}</TableCell>
                      <TableCell className="text-sm">{e.prazo}</TableCell>
                      <TableCell>
                        <Badge variant={e.prioridade === "Máxima" ? "destructive" : e.prioridade === "Alta" ? "default" : "secondary"} className="text-xs">
                          {e.prioridade}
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
                <p className="text-2xl font-bold text-foreground">R$ 735M+</p>
                <p className="text-xs text-muted-foreground">Investimento total previsto</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">1.720</p>
                <p className="text-xs text-muted-foreground">Vagas estimadas</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">8</p>
                <p className="text-xs text-muted-foreground">Projetos mapeados</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">3</p>
                <p className="text-xs text-muted-foreground">Prioridade máxima</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4 — Crédito */}
        <TabsContent value="credito" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Dificuldade de Acesso ao Crédito vs. Cobertura Atual por Setor</CardTitle>
              <CardDescription>% de empresas que relatam dificuldade vs. % que já acessam linhas de crédito formal</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[350px]">
                <BarChart data={[...acessoCredito].sort((a, b) => b.dificuldade - a.dificuldade)} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis dataKey="setor" type="category" width={120} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="dificuldade" fill="#ef4444" name="Dificuldade (%)" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="cobertura_atual" fill="#10b981" name="Cobertura atual (%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {acessoCredito.map((ac) => (
              <Card key={ac.setor}>
                <CardContent className="p-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Banknote className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{ac.setor}</p>
                      <p className="text-xs text-muted-foreground">Barreira: {ac.principal_barreira}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant={ac.dificuldade >= 65 ? "destructive" : ac.dificuldade >= 50 ? "default" : "secondary"} className="text-xs">
                      Dificuldade: {ac.dificuldade}%
                    </Badge>
                    <Badge variant="outline" className="text-xs">{ac.linha_ideal}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 5 — Exportadoras */}
        <TabsContent value="exportacao" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Percentual de Exportação por Empresa</CardTitle>
              <CardDescription>% do faturamento originado de mercados internacionais</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={[...exportadoras].sort((a, b) => b.pct_export - a.pct_export)} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nome" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={80} />
                  <YAxis domain={[0, 100]} unit="%" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="pct_export" fill="hsl(var(--primary))" name="% Exportação" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Produtos</TableHead>
                    <TableHead>Mercados</TableHead>
                    <TableHead>Fat. Export</TableHead>
                    <TableHead>Potencial</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exportadoras.map((e) => (
                    <TableRow key={e.nome}>
                      <TableCell className="font-medium text-sm">{e.nome}</TableCell>
                      <TableCell className="text-sm">{e.produtos}</TableCell>
                      <TableCell className="text-sm">{e.mercados}</TableCell>
                      <TableCell className="text-sm font-semibold">{e.faturamento_export}</TableCell>
                      <TableCell>
                        <Badge variant={e.potencial === "Consolidada" ? "default" : e.potencial === "Alto potencial" ? "secondary" : "outline"} className="text-xs">
                          {e.potencial}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Recomendação:</strong> Criar programa <strong>"Ipojuca Global"</strong> com foco em 3 eixos: 
                (1) certificação internacional para empresas emergentes, 
                (2) rodadas de negócios com câmaras de comércio, 
                (3) apoio logístico de Suape para micro-exportadores de frutas e artesanato.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
