import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";
import { Lightbulb, ShieldAlert } from "lucide-react";

const oportunidades = [
  { area: "Descomissionamento offshore", potencial: 95, setor: "Naval", prazo: "Curto", investimento: "R$ 2,8B", empregos: 4500, descricao: "Contratos de desativação de plataformas da Petrobras, com Estaleiro Atlântico Sul como hub" },
  { area: "Turismo de experiência", potencial: 88, setor: "Turismo", prazo: "Curto", investimento: "R$ 120M", empregos: 2200, descricao: "Ecoturismo, mergulho sustentável, roteiros gastronômicos e culturais em Porto de Galinhas e Maracaípe" },
  { area: "Energia solar distribuída", potencial: 82, setor: "Energia", prazo: "Médio", investimento: "R$ 340M", empregos: 800, descricao: "Irradiação solar de 5.8 kWh/m²/dia — ideal para microgeração em comércios e residências" },
  { area: "Hub logístico Suape", potencial: 79, setor: "Logística", prazo: "Médio", investimento: "R$ 890M", empregos: 3100, descricao: "Expansão de armazéns e centros de distribuição no entorno do complexo portuário" },
  { area: "Cachaça artesanal com IG", potencial: 72, setor: "Agroindústria", prazo: "Longo", investimento: "R$ 15M", empregos: 350, descricao: "Indicação Geográfica para cachaças de Ipojuca com exportação para Europa e Ásia" },
  { area: "Economia circular Suape", potencial: 68, setor: "Meio Ambiente", prazo: "Médio", investimento: "R$ 95M", empregos: 600, descricao: "Simbiose industrial entre empresas do complexo para reaproveitamento de resíduos" },
];

const barreiras = [
  { barreira: "Burocracia para licenciamento", impacto: 92, setores: "Todos", tipo: "Institucional", acao: "Alvará digital + silêncio positivo para baixo risco" },
  { barreira: "Déficit de qualificação técnica", impacto: 87, setores: "Indústria, Construção", tipo: "Capital Humano", acao: "Centro de formação SENAI-Suape com 8 cursos técnicos" },
  { barreira: "Infraestrutura viária degradada", impacto: 84, setores: "Logística, Comércio", tipo: "Infraestrutura", acao: "Plano viário municipal com prioridade PE-060 e acessos a Suape" },
  { barreira: "Conectividade digital precária", impacto: 78, setores: "Serviços, Comércio", tipo: "Infraestrutura", acao: "PPP para fibra óptica nos 5 distritos empresariais" },
  { barreira: "Acesso restrito a crédito", impacto: 75, setores: "MEIs, Agro, Pesca", tipo: "Financeiro", acao: "Fundo municipal de aval + convênio BNB/Crediamigo" },
  { barreira: "Insegurança pública", impacto: 71, setores: "Comércio, Turismo", tipo: "Segurança", acao: "Programa Ronda Empresarial com GCM + câmeras integradas" },
  { barreira: "Informalidade empresarial", impacto: 68, setores: "Turismo, Alimentação", tipo: "Institucional", acao: "Mutirão de formalização com isenção ISS por 24 meses" },
  { barreira: "Sazonalidade turística", impacto: 64, setores: "Turismo, Hotelaria", tipo: "Mercado", acao: "Calendário de eventos e turismo de negócios em baixa temporada" },
];

const radarData = [
  { dimensao: "Institucional", score: 35 },
  { dimensao: "Infraestrutura", score: 48 },
  { dimensao: "Capital Humano", score: 52 },
  { dimensao: "Financeiro", score: 41 },
  { dimensao: "Inovação", score: 29 },
  { dimensao: "Mercado", score: 63 },
];

export function OportunidadesBarreiras() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardContent className="pt-6 flex items-center gap-4">
          <Lightbulb className="h-10 w-10 text-primary" />
          <div>
            <p className="text-2xl font-bold text-foreground">6 Oportunidades</p>
            <p className="text-sm text-muted-foreground">R$ 4,26B em potencial de investimento • 11.550 empregos estimados</p>
          </div>
        </CardContent></Card>
        <Card><CardContent className="pt-6 flex items-center gap-4">
          <ShieldAlert className="h-10 w-10 text-destructive" />
          <div>
            <p className="text-2xl font-bold text-foreground">8 Barreiras Críticas</p>
            <p className="text-sm text-muted-foreground">Impacto médio de 77/100 sobre o ambiente de negócios</p>
          </div>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="oportunidades">
        <TabsList>
          <TabsTrigger value="oportunidades">Oportunidades</TabsTrigger>
          <TabsTrigger value="barreiras">Barreiras</TabsTrigger>
          <TabsTrigger value="radar">Competitividade</TabsTrigger>
        </TabsList>

        <TabsContent value="oportunidades" className="space-y-4">
          {oportunidades.map(o => (
            <Card key={o.area}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{o.area}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="secondary">{o.setor}</Badge>
                    <Badge>{o.prazo} prazo</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Progress value={o.potencial} className="h-2" />
                <p className="text-sm text-muted-foreground">{o.descricao}</p>
                <div className="flex gap-4 text-sm">
                  <span className="text-foreground font-medium">Investimento: {o.investimento}</span>
                  <span className="text-foreground font-medium">Empregos: {o.empregos.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="barreiras" className="space-y-4">
          <Card><CardContent className="pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barreiras} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis dataKey="barreira" type="category" width={180} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="impacto" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent></Card>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Barreira</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Impacto</TableHead>
                <TableHead>Ação Proposta</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {barreiras.map(b => (
                  <TableRow key={b.barreira}>
                    <TableCell className="font-medium">{b.barreira}</TableCell>
                    <TableCell><Badge variant="outline">{b.tipo}</Badge></TableCell>
                    <TableCell className="text-right font-bold">{b.impacto}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{b.acao}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="radar" className="space-y-4">
          <Card><CardHeader><CardTitle>Radar de Competitividade — Ipojuca</CardTitle></CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="dimensao" tick={{ fontSize: 11 }} />
                    <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm text-muted-foreground text-center mt-2">
                Inovação (29) e Institucional (35) são as dimensões mais críticas. Mercado (63) é a mais forte, 
                impulsionado pela proximidade de Suape e Porto de Galinhas.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
