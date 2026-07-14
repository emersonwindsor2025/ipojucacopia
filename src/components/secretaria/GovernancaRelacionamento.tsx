import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";
import { AlertTriangle, TrendingUp, Users, MessageSquare, Target, ThumbsUp, ThumbsDown, Minus } from "lucide-react";

/* ── 1. Top 10 Dificuldades ── */
const dificuldades = [
  { rank: 1, problema: "Burocracia para alvará/licenciamento", citacoes: 847, pct: 72, politica: "Alvará digital com prazo máximo de 5 dias úteis e silêncio positivo para baixo risco" },
  { rank: 2, problema: "Carga tributária municipal elevada", citacoes: 731, pct: 62, politica: "Programa de isenção progressiva de ISS para MEIs nos 2 primeiros anos" },
  { rank: 3, problema: "Falta de mão de obra qualificada", citacoes: 689, pct: 59, politica: "Plataforma Hub Ipojuca + parcerias SENAI/IFPE com cursos sob demanda empresarial" },
  { rank: 4, problema: "Infraestrutura viária precária", citacoes: 612, pct: 52, politica: "Plano municipal de logística com prioridade nas rotas Suape–centro e distritos industriais" },
  { rank: 5, problema: "Acesso limitado a crédito", citacoes: 578, pct: 49, politica: "Fundo municipal de aval + convênio BNB/Sebrae para microcrédito produtivo orientado" },
  { rank: 6, problema: "Insegurança pública", citacoes: 534, pct: 45, politica: "Programa 'Ronda Empresarial' com GCM em zonas comerciais + câmeras integradas" },
  { rank: 7, problema: "Internet instável/inexistente", citacoes: 498, pct: 42, politica: "PPP municipal para backbone de fibra óptica nos 5 distritos empresariais" },
  { rank: 8, problema: "Falta de espaço físico acessível", citacoes: 423, pct: 36, politica: "Criação de 3 centros de negócios compartilhados (coworkings públicos)" },
  { rank: 9, problema: "Dificuldade de acesso ao poder público", citacoes: 389, pct: 33, politica: "Balcão único empresarial + atendimento itinerante mensal nos distritos" },
  { rank: 10, problema: "Concorrência desleal (informalidade)", citacoes: 356, pct: 30, politica: "Mutirão de formalização com incentivos fiscais + campanha 'Compre Legal'" },
];

const dificuldadesChart = dificuldades.map(d => ({ name: d.problema.substring(0, 20) + "…", citacoes: d.citacoes }));

/* ── 2. Programas Anteriores ── */
const programas = [
  { nome: "Capacita Ipojuca 2023", participantes: 342, setorPrincipal: "Comércio (68%)", subAtendidos: "Indústria, Pesca", efetividade: 62, ajuste: "Incluir trilhas técnicas para indústria e logística portuária" },
  { nome: "Crédito Fácil Suape", participantes: 128, setorPrincipal: "Serviços (54%)", subAtendidos: "Agricultura, Turismo", efetividade: 45, ajuste: "Ampliar teto de R$ 20k para R$ 50k; simplificar documentação" },
  { nome: "Feira do Empreendedor", participantes: 89, setorPrincipal: "Alimentação (71%)", subAtendidos: "Tecnologia, Construção", efetividade: 78, ajuste: "Criar edição setorial para construção civil (Suape)" },
  { nome: "Mentoria Sebrae-Ipojuca", participantes: 56, setorPrincipal: "MEIs (82%)", subAtendidos: "EPPs, Médias", efetividade: 71, ajuste: "Expandir para EPPs com módulo de gestão financeira avançada" },
  { nome: "Digitaliza Ipojuca", participantes: 201, setorPrincipal: "Comércio (59%)", subAtendidos: "Pesca, Agro", efetividade: 38, ajuste: "Adotar abordagem presencial para setores com baixa literacia digital" },
];

/* ── 3. APL por Setor ── */
const aplSetores = [
  { setor: "Turismo & Hospitalidade", empresas: 187, interesse: 134, pctInteresse: 72, nucleos: ["Porto de Galinhas", "Maracaípe", "Cupe"], status: "Pronto para formação", cor: "#3b82f6" },
  { setor: "Alimentação & Gastronomia", empresas: 156, interesse: 112, pctInteresse: 72, nucleos: ["Centro", "Porto de Galinhas", "Camela"], status: "Pronto para formação", cor: "#10b981" },
  { setor: "Construção Civil", empresas: 98, interesse: 71, pctInteresse: 72, nucleos: ["Suape", "Nossa Sra. do Ó"], status: "Em articulação", cor: "#f59e0b" },
  { setor: "Pesca & Aquicultura", empresas: 67, interesse: 48, pctInteresse: 72, nucleos: ["Serrambi", "Porto de Galinhas"], status: "Em articulação", cor: "#8b5cf6" },
  { setor: "Tecnologia & Serviços Digitais", empresas: 34, interesse: 28, pctInteresse: 82, nucleos: ["Centro", "Suape"], status: "Embrionário", cor: "#ef4444" },
];

const aplPieData = aplSetores.map(s => ({ name: s.setor, value: s.interesse }));
const COLORS_APL = aplSetores.map(s => s.cor);

/* ── 4. Canais de Comunicação ── */
const canais = [
  { canal: "WhatsApp", empresas: 612, pct: 52, icone: "📱", estrategia: "Grupos setoriais + broadcast semanal com oportunidades e editais" },
  { canal: "E-mail", empresas: 306, pct: 26, icone: "📧", estrategia: "Newsletter quinzenal segmentada por porte e setor" },
  { canal: "Presencial", empresas: 165, pct: 14, icone: "🏢", estrategia: "Atendimento itinerante mensal + balcão no centro empresarial" },
  { canal: "App/Portal", empresas: 94, pct: 8, icone: "💻", estrategia: "Push notifications via Hub Ipojuca app + painel personalizado" },
];

const canaisChart = canais.map(c => ({ name: c.canal, empresas: c.empresas }));

/* ── 5. NPS ── */
const npsAtual = { promotores: 23, neutros: 38, detratores: 39, score: -16 };
const npsMetas = [
  { ano: "2024 (baseline)", promotores: 23, neutros: 38, detratores: 39, nps: -16 },
  { ano: "2025", promotores: 30, neutros: 40, detratores: 30, nps: 0 },
  { ano: "2026", promotores: 38, neutros: 37, detratores: 25, nps: 13 },
  { ano: "2027", promotores: 45, neutros: 35, detratores: 20, nps: 25 },
  { ano: "2028", promotores: 55, neutros: 30, detratores: 15, nps: 40 },
];

const npsAcoes = [
  { fase: "Ano 1 (2025)", foco: "Quick Wins", acoes: "Alvará digital, balcão único, grupos WhatsApp setoriais", metaNPS: 0 },
  { fase: "Ano 2 (2026)", foco: "Infraestrutura", acoes: "Fibra óptica, centros de negócios, rondas empresariais", metaNPS: 13 },
  { fase: "Ano 3 (2027)", foco: "Capacitação", acoes: "APLs operacionais, crédito ampliado, mentoria escalonada", metaNPS: 25 },
  { fase: "Ano 4 (2028)", foco: "Excelência", acoes: "Parque tecnológico, internacionalização, certificação ESG", metaNPS: 40 },
];

export function GovernancaRelacionamento() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-destructive mb-2" />
          <p className="text-2xl font-bold text-foreground">10</p>
          <p className="text-sm text-muted-foreground">Dificuldades Mapeadas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Users className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">816</p>
          <p className="text-sm text-muted-foreground">Participantes em Programas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Target className="mx-auto h-8 w-8 text-accent-foreground mb-2" />
          <p className="text-2xl font-bold text-foreground">393</p>
          <p className="text-sm text-muted-foreground">Empresas Interessadas em APL</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <div className={`mx-auto h-12 w-12 rounded-full flex items-center justify-center text-lg font-bold ${npsAtual.score < 0 ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
            {npsAtual.score}
          </div>
          <p className="text-sm text-muted-foreground mt-2">NPS Atual</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="dificuldades">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="dificuldades">Dificuldades</TabsTrigger>
          <TabsTrigger value="programas">Programas</TabsTrigger>
          <TabsTrigger value="apl">APLs</TabsTrigger>
          <TabsTrigger value="canais">Canais</TabsTrigger>
          <TabsTrigger value="nps">NPS</TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Dificuldades ── */}
        <TabsContent value="dificuldades" className="space-y-4">
          <Card><CardHeader><CardTitle>Top 10 Dificuldades dos Empresários de Ipojuca</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dificuldadesChart} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="citacoes" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Dificuldade</TableHead>
                <TableHead className="text-right">Citações</TableHead>
                <TableHead>Política Proposta</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {dificuldades.map(d => (
                  <TableRow key={d.rank}>
                    <TableCell className="font-bold">{d.rank}</TableCell>
                    <TableCell>{d.problema}</TableCell>
                    <TableCell className="text-right">{d.citacoes} ({d.pct}%)</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{d.politica}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        {/* ── Tab 2: Programas Anteriores ── */}
        <TabsContent value="programas" className="space-y-4">
          {programas.map(p => (
            <Card key={p.nome}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{p.nome}</CardTitle>
                  <Badge variant={p.efetividade >= 70 ? "default" : p.efetividade >= 50 ? "secondary" : "destructive"}>
                    Efetividade: {p.efetividade}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Progress value={p.efetividade} className="h-2" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div><span className="font-medium text-foreground">Participantes:</span> <span className="text-muted-foreground">{p.participantes}</span></div>
                  <div><span className="font-medium text-foreground">Setor principal:</span> <span className="text-muted-foreground">{p.setorPrincipal}</span></div>
                  <div><span className="font-medium text-foreground">Sub-atendidos:</span> <Badge variant="outline" className="ml-1">{p.subAtendidos}</Badge></div>
                </div>
                <p className="text-sm"><span className="font-medium text-foreground">Ajuste necessário:</span> <span className="text-muted-foreground">{p.ajuste}</span></p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ── Tab 3: APLs ── */}
        <TabsContent value="apl" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card><CardHeader><CardTitle>Interesse em APL por Setor</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={aplPieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, value }) => `${name.substring(0, 12)}… (${value})`}>
                        {aplPieData.map((_, i) => <Cell key={i} fill={COLORS_APL[i]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card><CardHeader><CardTitle>Arranjos Produtivos Propostos</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {aplSetores.map(s => (
                  <div key={s.setor} className="border rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{s.setor}</span>
                      <Badge variant={s.status === "Pronto para formação" ? "default" : "secondary"}>{s.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{s.interesse} de {s.empresas} empresas interessadas • Núcleos: {s.nucleos.join(", ")}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Tab 4: Canais ── */}
        <TabsContent value="canais" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card><CardHeader><CardTitle>Canal Preferido de Comunicação</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={canaisChart}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="empresas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card><CardHeader><CardTitle>Estratégia por Canal</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canais.map(c => (
                  <div key={c.canal} className="flex gap-3 items-start border rounded-lg p-3">
                    <span className="text-2xl">{c.icone}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{c.canal}</span>
                        <Badge variant="outline">{c.pct}%</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{c.estrategia}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Tab 5: NPS ── */}
        <TabsContent value="nps" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card><CardContent className="pt-6 text-center">
              <ThumbsUp className="mx-auto h-6 w-6 text-primary mb-1" />
              <p className="text-2xl font-bold text-foreground">{npsAtual.promotores}%</p>
              <p className="text-sm text-muted-foreground">Promotores</p>
            </CardContent></Card>
            <Card><CardContent className="pt-6 text-center">
              <Minus className="mx-auto h-6 w-6 text-muted-foreground mb-1" />
              <p className="text-2xl font-bold text-foreground">{npsAtual.neutros}%</p>
              <p className="text-sm text-muted-foreground">Neutros</p>
            </CardContent></Card>
            <Card><CardContent className="pt-6 text-center">
              <ThumbsDown className="mx-auto h-6 w-6 text-destructive mb-1" />
              <p className="text-2xl font-bold text-foreground">{npsAtual.detratores}%</p>
              <p className="text-sm text-muted-foreground">Detratores</p>
            </CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>Evolução NPS — Meta 4 Anos</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={npsMetas}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="ano" tick={{ fontSize: 11 }} />
                    <YAxis domain={[-30, 50]} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="nps" name="NPS" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 5 }} />
                    <Line type="monotone" dataKey="promotores" name="Promotores %" stroke="#10b981" strokeDasharray="5 5" />
                    <Line type="monotone" dataKey="detratores" name="Detratores %" stroke="#ef4444" strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Plano de Ação por Fase</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Fase</TableHead>
                  <TableHead>Foco</TableHead>
                  <TableHead>Ações Principais</TableHead>
                  <TableHead className="text-right">Meta NPS</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {npsAcoes.map(a => (
                    <TableRow key={a.fase}>
                      <TableCell className="font-medium">{a.fase}</TableCell>
                      <TableCell><Badge variant="secondary">{a.foco}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{a.acoes}</TableCell>
                      <TableCell className="text-right font-bold">{a.metaNPS > 0 ? "+" : ""}{a.metaNPS}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
