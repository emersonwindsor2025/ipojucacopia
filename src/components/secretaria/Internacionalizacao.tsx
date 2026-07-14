import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Globe, Plane, DollarSign, Award } from "lucide-react";

const empresasExport = [
  { empresa: "Refinaria Clara Camarão", setor: "Petroquímica", destinos: "EUA, Argentina, Chile", faturamentoExport: "R$ 2,4B", prontidao: 95 },
  { empresa: "Estaleiro Atlântico Sul", setor: "Naval", destinos: "Noruega, Angola", faturamentoExport: "R$ 890M", prontidao: 88 },
  { empresa: "PetroRecôncavo Suape", setor: "Energia", destinos: "Colômbia, México", faturamentoExport: "R$ 340M", prontidao: 82 },
  { empresa: "Suape Ambiental", setor: "Meio Ambiente", destinos: "Portugal, Moçambique", faturamentoExport: "R$ 45M", prontidao: 65 },
  { empresa: "Galinhas Dive Center", setor: "Turismo", destinos: "EUA, Europa (turistas)", faturamentoExport: "R$ 8M", prontidao: 58 },
  { empresa: "Cachaça Maracaípe", setor: "Bebidas", destinos: "França, Alemanha, Japão", faturamentoExport: "R$ 3,2M", prontidao: 52 },
  { empresa: "Artesanato do Mangue", setor: "Artesanato", destinos: "Em prospecção", faturamentoExport: "R$ 0,8M", prontidao: 35 },
];

const trilhasInternac = [
  {
    nome: "Trilha 1 — Preparação para Exportação",
    publico: "Empresas com potencial mas sem experiência exportadora",
    etapas: ["Diagnóstico de prontidão exportadora", "Adequação de embalagem e rotulagem", "Registro no Siscomex/Radar", "Certificações internacionais (ISO, HACCP)"],
    investimento: "R$ 2,8M",
    meta: "20 empresas exportadoras em 24 meses",
  },
  {
    nome: "Trilha 2 — Aceleração Exportadora",
    publico: "Empresas já exportadoras buscando novos mercados",
    etapas: ["Inteligência de mercado por país-alvo", "Participação em feiras internacionais", "Missões comerciais (APEX/Sebrae)", "Estratégia de marca internacional"],
    investimento: "R$ 4,5M",
    meta: "Duplicar destinos de exportação",
  },
  {
    nome: "Trilha 3 — Atração de IDE",
    publico: "Investidores estrangeiros potenciais",
    etapas: ["Portfólio de oportunidades Ipojuca", "Road-shows em Dubai, Houston, Oslo", "Incentivos fiscais para IDE", "Escritório de apoio ao investidor"],
    investimento: "R$ 3,2M",
    meta: "3 novos investimentos estrangeiros/ano",
  },
];

const mercadosAlvo = [
  { pais: "EUA", setor: "Petroquímica/Naval", potencial: 95, barreiras: "Certificações técnicas" },
  { pais: "Portugal", setor: "Turismo/Serviços", potencial: 82, barreiras: "Competição com Nordeste (BA, CE)" },
  { pais: "Noruega", setor: "Offshore/Descom.", potencial: 78, barreiras: "Padrões ambientais rigorosos" },
  { pais: "Argentina", setor: "Derivados petróleo", potencial: 72, barreiras: "Instabilidade cambial" },
  { pais: "França", setor: "Cachaça/Gastronomia", potencial: 68, barreiras: "Regulamentação EU para bebidas" },
  { pais: "Japão", setor: "Bebidas premium", potencial: 62, barreiras: "Logística e custos de frete" },
];

const mercadosChart = mercadosAlvo.map(m => ({ name: m.pais, potencial: m.potencial }));

export function Internacionalizacao() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Globe className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">7</p>
          <p className="text-sm text-muted-foreground">Empresas Exportadoras</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Plane className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">6</p>
          <p className="text-sm text-muted-foreground">Mercados-Alvo</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <DollarSign className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">R$ 10,5M</p>
          <p className="text-sm text-muted-foreground">Investimento Programa</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Award className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">20</p>
          <p className="text-sm text-muted-foreground">Meta Novas Exportadoras</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="empresas">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="empresas">Empresas</TabsTrigger>
          <TabsTrigger value="trilhas">Programa</TabsTrigger>
          <TabsTrigger value="mercados">Mercados-Alvo</TabsTrigger>
        </TabsList>

        <TabsContent value="empresas" className="space-y-4">
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Destinos</TableHead>
                <TableHead className="text-right">Fat. Export</TableHead>
                <TableHead>Prontidão</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {empresasExport.map(e => (
                  <TableRow key={e.empresa}>
                    <TableCell className="font-medium">{e.empresa}</TableCell>
                    <TableCell><Badge variant="outline">{e.setor}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{e.destinos}</TableCell>
                    <TableCell className="text-right">{e.faturamentoExport}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={e.prontidao} className="h-2 w-16" />
                        <span className="text-sm">{e.prontidao}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="trilhas" className="space-y-4">
          {trilhasInternac.map(t => (
            <Card key={t.nome}>
              <CardHeader><CardTitle className="text-base">{t.nome}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm"><span className="font-medium text-foreground">Público:</span> <span className="text-muted-foreground">{t.publico}</span></p>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Etapas</p>
                  <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                    {t.etapas.map(e => <li key={e}>{e}</li>)}
                  </ol>
                </div>
                <div className="flex gap-4 text-sm">
                  <span><span className="font-medium text-foreground">Investimento:</span> <span className="text-muted-foreground">{t.investimento}</span></span>
                  <span><span className="font-medium text-foreground">Meta:</span> <span className="text-muted-foreground">{t.meta}</span></span>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="mercados" className="space-y-4">
          <Card><CardHeader><CardTitle>Potencial por Mercado-Alvo</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mercadosChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="potencial" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead>País</TableHead>
                <TableHead>Setor Prioritário</TableHead>
                <TableHead className="text-right">Potencial</TableHead>
                <TableHead>Barreiras</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {mercadosAlvo.map(m => (
                  <TableRow key={m.pais}>
                    <TableCell className="font-medium">{m.pais}</TableCell>
                    <TableCell>{m.setor}</TableCell>
                    <TableCell className="text-right font-bold">{m.potencial}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{m.barreiras}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
