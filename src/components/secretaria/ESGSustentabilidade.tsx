import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  Leaf, ShieldAlert, Recycle, Sun, HeartHandshake, Award,
  AlertTriangle, Users, Accessibility, Building2, Zap,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// ─── Dados estimados: IBAMA, CPRH-PE, RAIS/CAGED, Prefeitura de Ipojuca ───

const semLicenca = [
  { setor: "Comércio", total: 1842, sem_licenca: 1105, pct: 60, risco: "Baixo", prazo: "12 meses" },
  { setor: "Aloj./Alimentação", total: 987, sem_licenca: 632, pct: 64, risco: "Médio", prazo: "6 meses" },
  { setor: "Construção", total: 278, sem_licenca: 89, pct: 32, risco: "Alto", prazo: "3 meses" },
  { setor: "Ind. Transformação", total: 312, sem_licenca: 47, pct: 15, risco: "Crítico", prazo: "Imediato" },
  { setor: "Serv. Administrativos", total: 198, sem_licenca: 119, pct: 60, risco: "Baixo", prazo: "12 meses" },
  { setor: "Agropecuária", total: 112, sem_licenca: 62, pct: 55, risco: "Médio", prazo: "6 meses" },
  { setor: "Transp./Logística", total: 245, sem_licenca: 54, pct: 22, risco: "Alto", prazo: "3 meses" },
  { setor: "Saúde", total: 156, sem_licenca: 28, pct: 18, risco: "Alto", prazo: "3 meses" },
];

const residuos = [
  { tipo: "Resíduos sólidos urbanos (RSU)", volume_ton_ano: 18500, descarte_adequado: 62, destino: "Aterro sanitário CTR-PE", gap: "38% em lixões/áreas irregulares" },
  { tipo: "Resíduos industriais (Classe I)", volume_ton_ano: 4200, descarte_adequado: 85, destino: "Coprocessamento / Aterro industrial", gap: "15% sem rastreabilidade" },
  { tipo: "Resíduos industriais (Classe II)", volume_ton_ano: 12800, descarte_adequado: 72, destino: "Reciclagem / Aterro sanitário", gap: "28% sem destinação controlada" },
  { tipo: "Resíduos de construção (RCC)", volume_ton_ano: 8500, descarte_adequado: 35, destino: "Áreas de transbordo", gap: "65% descarte irregular" },
  { tipo: "Resíduos orgânicos (alimentação)", volume_ton_ano: 3200, descarte_adequado: 18, destino: "Aterro (sem compostagem)", gap: "82% sem aproveitamento" },
  { tipo: "Resíduos de saúde (RSS)", volume_ton_ano: 420, descarte_adequado: 92, destino: "Incineração / Autoclave", gap: "8% sem segregação correta" },
  { tipo: "Óleos e graxas (portuário)", volume_ton_ano: 1800, descarte_adequado: 78, destino: "Rerrefino / Tratamento", gap: "22% sem controle" },
];

const empresasESG = [
  { nome: "Refinaria Clara Camarão", setor: "Petroquímica", ambiental: 82, social: 75, governanca: 90, destaque: "Programa de reflorestamento de mangue (200 ha)" },
  { nome: "Estaleiro Atlântico Sul", setor: "Naval", ambiental: 70, social: 68, governanca: 85, destaque: "Programa Jovem Aprendiz com 150 vagas/ano" },
  { nome: "Porto de Galinhas Resorts", setor: "Turismo", ambiental: 88, social: 82, governanca: 78, destaque: "100% energia solar, programa de inclusão comunitária" },
  { nome: "Cooperativa Agrícola do Litoral", setor: "Agropecuária", ambiental: 85, social: 90, governanca: 72, destaque: "Agricultura orgânica + emprega 80% mulheres" },
  { nome: "SolarSuape Energia", setor: "Energia", ambiental: 95, social: 70, governanca: 82, destaque: "Instalou 320 painéis em escolas públicas" },
  { nome: "BioIpojuca Agrotech", setor: "Agritech", ambiental: 92, social: 65, governanca: 75, destaque: "Biodefensivos que substituem agrotóxicos" },
  { nome: "PetroQuímica Suape", setor: "Química", ambiental: 78, social: 72, governanca: 88, destaque: "Reciclagem de 95% do PET produzido" },
];

const programaSolar = [
  { fase: "Fase 1 — Diagnóstico", prazo: "2025 T1-T2", acoes: "Mapeamento de 500 pequenos negócios com maior consumo energético; parceria com CELPE para dados", investimento: "R$ 120K", meta: "500 diagnósticos" },
  { fase: "Fase 2 — Microgeração", prazo: "2025 T3–2026 T2", acoes: "Instalação de painéis solares em 200 MEIs/Micro via financiamento BNB (FNE Sol) com subsídio de 40%", investimento: "R$ 4,8M", meta: "200 instalações" },
  { fase: "Fase 3 — Cooperativas", prazo: "2026 T3–2027", acoes: "Criação de 3 cooperativas de energia solar comunitária em bairros comerciais (Centro, Nossa Sra. do Ó, Camela)", investimento: "R$ 2,2M", meta: "3 cooperativas, 800 beneficiados" },
  { fase: "Fase 4 — Escala", prazo: "2027-2028", acoes: "Expansão para 1.000 empresas; criação do Selo 'Ipojuca Solar' com benefício fiscal (redução de 20% no ISS)", investimento: "R$ 8,5M", meta: "1.000 empresas solares" },
];

const inclusao = [
  { indicador: "Empresas que empregam PCD", atual: 8, meta: 15, total_empresas: 349, obrigatoriedade: "Lei 8.213 (100+ func.)" },
  { indicador: "Mulheres em liderança", atual: 34, meta: 45, total_empresas: 1483, obrigatoriedade: "Voluntário" },
  { indicador: "Jovens aprendizes (14-24)", atual: 12, meta: 25, total_empresas: 524, obrigatoriedade: "Lei 10.097 (CLT)" },
  { indicador: "Funcionários de comunidades vulneráveis", atual: 22, meta: 35, total_empresas: 960, obrigatoriedade: "Voluntário" },
  { indicador: "Empreendedores negros/pardos", atual: 52, meta: 55, total_empresas: 2268, obrigatoriedade: "Voluntário" },
  { indicador: "Empresas com política de diversidade formal", atual: 6, meta: 20, total_empresas: 262, obrigatoriedade: "Voluntário" },
];

const COLORS = ["hsl(var(--primary))", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899"];

const chartConfig = {
  sem_licenca: { label: "Sem licença", color: "#ef4444" },
  descarte_adequado: { label: "Descarte adequado %", color: "#10b981" },
  ambiental: { label: "Ambiental", color: "#10b981" },
  social: { label: "Social", color: "hsl(var(--primary))" },
  governanca: { label: "Governança", color: "#8b5cf6" },
  atual: { label: "Atual %", color: "hsl(var(--primary))" },
  meta: { label: "Meta %", color: "#10b981" },
};

export function ESGSustentabilidade() {
  const totalSemLicenca = semLicenca.reduce((s, r) => s + r.sem_licenca, 0);
  const totalResiduos = residuos.reduce((s, r) => s + r.volume_ton_ano, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Leaf className="h-6 w-6 text-primary" />
          ESG & Sustentabilidade — Ipojuca
        </h2>
        <p className="text-muted-foreground text-sm">
          Diagnóstico ambiental, social e de governança do ecossistema empresarial. Fontes: CPRH-PE, IBAMA, RAIS, Prefeitura.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Sem Licença Ambiental", value: totalSemLicenca.toLocaleString("pt-BR"), icon: ShieldAlert },
          { label: "Resíduos/ano", value: `${(totalResiduos / 1000).toFixed(1)}K ton`, icon: Recycle },
          { label: "Empresas ESG Destaque", value: "7", icon: Award },
          { label: "Meta Solar", value: "1.000 empresas", icon: Sun },
          { label: "PCD empregadas", value: "8%", icon: Accessibility },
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

      <Tabs defaultValue="licenca" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="licenca">Licença Ambiental</TabsTrigger>
          <TabsTrigger value="residuos">Passivo Ambiental</TabsTrigger>
          <TabsTrigger value="esg">Empresa Cidadã</TabsTrigger>
          <TabsTrigger value="solar">Transição Solar</TabsTrigger>
          <TabsTrigger value="inclusao">Inclusão Produtiva</TabsTrigger>
        </TabsList>

        {/* TAB 1 */}
        <TabsContent value="licenca" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Empresas sem Licença Ambiental por Setor</CardTitle>
              <CardDescription>Quantidade absoluta e nível de risco ambiental associado</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[350px]">
                <BarChart data={[...semLicenca].sort((a, b) => b.sem_licenca - a.sem_licenca)} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="setor" type="category" width={130} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="sem_licenca" fill="#ef4444" name="Sem licença" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Setor</TableHead>
                    <TableHead className="text-center">Total</TableHead>
                    <TableHead className="text-center">Sem Licença</TableHead>
                    <TableHead className="text-center">%</TableHead>
                    <TableHead>Risco</TableHead>
                    <TableHead>Prazo Regularização</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...semLicenca].sort((a, b) => { const o = ["Crítico","Alto","Médio","Baixo"]; return o.indexOf(a.risco) - o.indexOf(b.risco); }).map((r) => (
                    <TableRow key={r.setor}>
                      <TableCell className="font-medium text-sm">{r.setor}</TableCell>
                      <TableCell className="text-center text-sm">{r.total}</TableCell>
                      <TableCell className="text-center text-sm font-semibold">{r.sem_licenca}</TableCell>
                      <TableCell className="text-center text-sm">{r.pct}%</TableCell>
                      <TableCell>
                        <Badge variant={r.risco === "Crítico" ? "destructive" : r.risco === "Alto" ? "default" : "secondary"} className="text-xs">{r.risco}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{r.prazo}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Plano de Regularização:</strong> Priorizar <strong>Indústria (47 empresas, risco crítico)</strong> com 
                fiscalização imediata + apoio técnico CPRH. Para Construção e Logística, mutirão de licenciamento simplificado em 3 meses. 
                Para Comércio e Serviços, programa de auto-regularização com prazo de 12 meses e isenção de taxa municipal.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2 */}
        <TabsContent value="residuos" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Adequação do Descarte por Tipo de Resíduo</CardTitle>
              <CardDescription>% de descarte adequado vs. volume gerado (ton/ano)</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[350px]">
                <BarChart data={residuos} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis dataKey="tipo" type="category" width={180} tick={{ fontSize: 9 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="descarte_adequado" fill="#10b981" name="Descarte adequado %" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-red-200 dark:border-red-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" /> Passivos Críticos
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>Orgânicos (18% adequado)</strong> — 2.624 ton/ano sem compostagem; oportunidade de usina de biogás</li>
                  <li>• <strong>Construção (35%)</strong> — 5.525 ton/ano em descarte irregular; necessita ATT municipal</li>
                  <li>• <strong>RSU (62%)</strong> — 7.030 ton/ano fora do aterro sanitário; ampliar coleta seletiva</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-green-200 dark:border-green-900">
              <CardContent className="p-4">
                <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                  <Recycle className="h-4 w-4 text-green-600" /> Boas Práticas
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• <strong>RSS (92%)</strong> — hospitais e clínicas com boa segregação</li>
                  <li>• <strong>Ind. Classe I (85%)</strong> — Suape exige rastreabilidade de resíduos perigosos</li>
                  <li>• <strong>Óleos (78%)</strong> — programa portuário de coleta funciona bem</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3 */}
        <TabsContent value="esg" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Empresas com práticas ESG destacadas — candidatas ao selo <strong>"Empresa Cidadã de Ipojuca"</strong>.
          </p>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Score ESG por Empresa (0-100)</CardTitle>
              <CardDescription>Avaliação nos 3 pilares: Ambiental, Social e Governança</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={empresasESG} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nome" tick={{ fontSize: 8 }} angle={-20} textAnchor="end" height={80} />
                  <YAxis domain={[0, 100]} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="ambiental" fill="#10b981" name="Ambiental" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="social" fill="hsl(var(--primary))" name="Social" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="governanca" fill="#8b5cf6" name="Governança" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-3">
            {empresasESG.map((e) => (
              <Card key={e.nome} className="hover:shadow-md transition-shadow">
                <CardContent className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground flex items-center gap-1">
                      <Award className="h-3 w-3 text-primary" /> {e.nome}
                    </p>
                    <Badge variant="outline" className="text-xs">{e.setor}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{e.destaque}</p>
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="text-xs">A: {e.ambiental}</Badge>
                    <Badge variant="secondary" className="text-xs">S: {e.social}</Badge>
                    <Badge variant="secondary" className="text-xs">G: {e.governanca}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 4 */}
        <TabsContent value="solar" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Programa <strong>"Ipojuca Solar"</strong> de transição para energia renovável com foco em pequenos negócios. 
            Investimento total: <strong>R$ 15,6M</strong> em 4 fases.
          </p>
          {programaSolar.map((f) => (
            <Card key={f.fase} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sun className="h-4 w-4 text-primary shrink-0" /> {f.fase}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{f.prazo}</Badge>
                    <Badge variant="secondary" className="text-xs">{f.investimento}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-sm text-muted-foreground">{f.acoes}</p>
                <p className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <Zap className="h-3 w-3 text-primary" /> Meta: {f.meta}
                </p>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">R$ 15,6M</p>
                <p className="text-xs text-muted-foreground">Investimento total</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">1.000</p>
                <p className="text-xs text-muted-foreground">Empresas solares (meta)</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">3</p>
                <p className="text-xs text-muted-foreground">Cooperativas de energia</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">~40%</p>
                <p className="text-xs text-muted-foreground">Redução na conta de luz</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5 */}
        <TabsContent value="inclusao" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Indicadores de Inclusão Produtiva — Atual vs. Meta</CardTitle>
              <CardDescription>% de empresas que atendem cada critério de inclusão</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={inclusao} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="indicador" tick={{ fontSize: 8 }} angle={-15} textAnchor="end" height={80} />
                  <YAxis domain={[0, 60]} unit="%" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="atual" fill="hsl(var(--primary))" name="Atual %" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="meta" fill="#10b981" name="Meta %" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-3">
            {inclusao.map((ind) => (
              <Card key={ind.indicador}>
                <CardContent className="p-3 text-center space-y-1">
                  <p className="text-xs text-muted-foreground leading-tight">{ind.indicador}</p>
                  <p className="text-2xl font-bold text-foreground">{ind.atual}%</p>
                  <div className="flex justify-center gap-2">
                    <Badge variant={ind.atual >= ind.meta ? "default" : "secondary"} className="text-xs">Meta: {ind.meta}%</Badge>
                    <Badge variant="outline" className="text-xs">{ind.total_empresas.toLocaleString("pt-BR")} empr.</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{ind.obrigatoriedade}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Programa de Ação:</strong> (1) Fiscalização ativa da Lei de Cotas PCD nas 349 empresas obrigadas, 
                (2) Selo "Diversa Ipojuca" com benefício fiscal para empresas com política formal de diversidade, 
                (3) Programa de mentoria para mulheres empreendedoras com meta de 45% até 2027, 
                (4) Parceria com CIEE/IEL para ampliar vagas de jovem aprendiz de comunidades vulneráveis.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
