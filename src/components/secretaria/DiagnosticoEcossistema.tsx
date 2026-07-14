import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Building2, TrendingUp, Users, MapPin } from "lucide-react";

const resumo = {
  totalEmpresas: 3847,
  meis: 2156,
  epp: 1203,
  medio: 389,
  grande: 99,
  taxaCrescimento: 8.7,
  taxaMortalidade: 14.2,
  empregosFormal: 42300,
};

const porteData = [
  { name: "MEI", value: 2156, cor: "#3b82f6" },
  { name: "EPP", value: 1203, cor: "#10b981" },
  { name: "Médio", value: 389, cor: "#f59e0b" },
  { name: "Grande", value: 99, cor: "#8b5cf6" },
];

const setorData = [
  { setor: "Comércio", empresas: 1284, pct: 33, empregos: 8450 },
  { setor: "Serviços", empresas: 987, pct: 26, empregos: 12300 },
  { setor: "Indústria", empresas: 423, pct: 11, empregos: 14200 },
  { setor: "Turismo & Hospitalidade", empresas: 398, pct: 10, empregos: 3800 },
  { setor: "Construção Civil", empresas: 312, pct: 8, empregos: 2100 },
  { setor: "Alimentação", empresas: 267, pct: 7, empregos: 1050 },
  { setor: "Agropecuária & Pesca", empresas: 176, pct: 5, empregos: 400 },
];

const bairrosConcentracao = [
  { bairro: "Centro (N. Sra. do Ó)", empresas: 842, densidade: "Alta", infraestrutura: 78 },
  { bairro: "Porto de Galinhas", empresas: 534, densidade: "Alta", infraestrutura: 72 },
  { bairro: "Suape (Complexo)", empresas: 412, densidade: "Média-Alta", infraestrutura: 91 },
  { bairro: "Camela", empresas: 298, densidade: "Média", infraestrutura: 54 },
  { bairro: "Ipojuca-Sede", empresas: 267, densidade: "Média", infraestrutura: 61 },
  { bairro: "Serrambi", empresas: 189, densidade: "Baixa", infraestrutura: 45 },
  { bairro: "Rurópolis", empresas: 112, densidade: "Baixa", infraestrutura: 32 },
];

const indicadores = [
  { indicador: "PIB per capita municipal", valor: "R$ 78.400", comparativo: "3.2x média PE", status: "positivo" },
  { indicador: "Taxa de formalização", valor: "56%", comparativo: "Abaixo da média nacional (62%)", status: "alerta" },
  { indicador: "Razão empregos/população", valor: "0.41", comparativo: "Acima da média PE (0.28)", status: "positivo" },
  { indicador: "Tempo médio abertura empresa", valor: "23 dias", comparativo: "Acima da meta (5 dias)", status: "critico" },
  { indicador: "Sobrevivência 2 anos (MEI)", valor: "62%", comparativo: "Abaixo da média BR (78%)", status: "alerta" },
  { indicador: "Índice de diversificação", valor: "0.68", comparativo: "Moderado (ideal > 0.75)", status: "alerta" },
];

export function DiagnosticoEcossistema() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Building2 className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">{resumo.totalEmpresas.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Empresas Ativas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Users className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">{resumo.empregosFormal.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Empregos Formais</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <TrendingUp className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">+{resumo.taxaCrescimento}%</p>
          <p className="text-sm text-muted-foreground">Crescimento Anual</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <MapPin className="mx-auto h-8 w-8 text-destructive mb-2" />
          <p className="text-2xl font-bold text-foreground">{resumo.taxaMortalidade}%</p>
          <p className="text-sm text-muted-foreground">Taxa Mortalidade</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="composicao">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="composicao">Composição</TabsTrigger>
          <TabsTrigger value="setores">Setores</TabsTrigger>
          <TabsTrigger value="territorial">Distribuição Territorial</TabsTrigger>
          <TabsTrigger value="indicadores">Indicadores-Chave</TabsTrigger>
        </TabsList>

        <TabsContent value="composicao" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card><CardHeader><CardTitle>Distribuição por Porte</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={porteData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                        {porteData.map((d, i) => <Cell key={i} fill={d.cor} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card><CardHeader><CardTitle>Perfil do Ecossistema</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {porteData.map(p => (
                  <div key={p.name} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground font-medium">{p.name}</span>
                      <span className="text-muted-foreground">{p.value} ({Math.round(p.value / resumo.totalEmpresas * 100)}%)</span>
                    </div>
                    <Progress value={p.value / resumo.totalEmpresas * 100} className="h-2" />
                  </div>
                ))}
                <p className="text-sm text-muted-foreground mt-4">
                  O ecossistema de Ipojuca é dominado por MEIs (56%), refletindo a natureza microempresarial 
                  do comércio local e turismo, com concentração industrial em grandes empresas no Complexo de Suape.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="setores" className="space-y-4">
          <Card><CardHeader><CardTitle>Empresas por Setor Econômico</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={setorData} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="setor" type="category" width={160} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="empresas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Setor</TableHead>
                <TableHead className="text-right">Empresas</TableHead>
                <TableHead className="text-right">% do Total</TableHead>
                <TableHead className="text-right">Empregos</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {setorData.map(s => (
                  <TableRow key={s.setor}>
                    <TableCell className="font-medium">{s.setor}</TableCell>
                    <TableCell className="text-right">{s.empresas.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{s.pct}%</TableCell>
                    <TableCell className="text-right">{s.empregos.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="territorial" className="space-y-4">
          <Card><CardHeader><CardTitle>Concentração Empresarial por Bairro</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Bairro</TableHead>
                  <TableHead className="text-right">Empresas</TableHead>
                  <TableHead>Densidade</TableHead>
                  <TableHead>Infraestrutura</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {bairrosConcentracao.map(b => (
                    <TableRow key={b.bairro}>
                      <TableCell className="font-medium">{b.bairro}</TableCell>
                      <TableCell className="text-right">{b.empresas}</TableCell>
                      <TableCell><Badge variant={b.densidade.includes("Alta") ? "default" : "secondary"}>{b.densidade}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={b.infraestrutura} className="h-2 w-20" />
                          <span className="text-sm text-muted-foreground">{b.infraestrutura}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="indicadores" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {indicadores.map(ind => (
              <Card key={ind.indicador}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{ind.indicador}</p>
                      <p className="text-2xl font-bold text-foreground mt-1">{ind.valor}</p>
                      <p className="text-xs text-muted-foreground mt-1">{ind.comparativo}</p>
                    </div>
                    <Badge variant={ind.status === "positivo" ? "default" : ind.status === "alerta" ? "secondary" : "destructive"}>
                      {ind.status === "positivo" ? "✓" : ind.status === "alerta" ? "⚠" : "✗"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
