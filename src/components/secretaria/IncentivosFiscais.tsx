import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Receipt, Gift, TrendingDown, Shield } from "lucide-react";

const politicasAtuais = [
  { politica: "Isenção ISS para MEIs (12 meses)", beneficiarios: 1245, impactoFiscal: "R$ 2,8M/ano", status: "Ativa", efetividade: 72 },
  { politica: "Redução IPTU zona industrial", beneficiarios: 87, impactoFiscal: "R$ 12,4M/ano", status: "Ativa", efetividade: 85 },
  { politica: "Incentivo à formalização (REDESIM)", beneficiarios: 456, impactoFiscal: "R$ 1,2M/ano", status: "Ativa", efetividade: 58 },
  { politica: "Crédito presumido ISS turismo", beneficiarios: 198, impactoFiscal: "R$ 3,1M/ano", status: "Ativa", efetividade: 64 },
];

const propostasNovas = [
  {
    proposta: "ISS Zero para Startups (36 meses)",
    justificativa: "Atrair empresas de tecnologia e diversificar a base econômica além de Suape",
    publicoAlvo: "Startups com até 3 anos e faturamento < R$ 360k",
    impactoEstimado: "R$ 800k/ano de renúncia vs R$ 4,2M em geração de emprego e renda",
    prioridade: "Alta",
  },
  {
    proposta: "IPTU Social para empresas com programas de inclusão",
    justificativa: "Incentivar contratação de PCD, jovens aprendizes e mulheres chefes de família",
    publicoAlvo: "Empresas com mais de 10 funcionários que cumpram metas de inclusão",
    impactoEstimado: "R$ 1,5M/ano de renúncia vs impacto social em 2.300 famílias",
    prioridade: "Alta",
  },
  {
    proposta: "Zona Franca do Turismo Sustentável",
    justificativa: "Criar cluster de turismo de experiência com incentivos para certificação ESG",
    publicoAlvo: "Pousadas, restaurantes e operadores turísticos em Porto de Galinhas e Maracaípe",
    impactoEstimado: "R$ 2,1M/ano de renúncia vs R$ 18M em investimentos privados",
    prioridade: "Média",
  },
  {
    proposta: "Microcrédito municipal com juros subsidiados",
    justificativa: "82% dos pequenos negócios rurais não têm acesso a crédito formal",
    publicoAlvo: "MEIs e EPPs com faturamento até R$ 81k em áreas rurais",
    impactoEstimado: "R$ 3M em fundo rotativo, retorno esperado de 89%",
    prioridade: "Alta",
  },
  {
    proposta: "Incentivo fiscal para energia solar",
    justificativa: "Reduzir custos operacionais e atender metas ESG municipais",
    publicoAlvo: "Empresas que instalem sistemas fotovoltaicos nos próximos 24 meses",
    impactoEstimado: "R$ 600k/ano de renúncia vs R$ 8M em investimentos privados",
    prioridade: "Média",
  },
];

const comparativoPE = [
  { municipio: "Ipojuca", issMinimo: "2%", iptuIndustrial: "0.8%", incentivos: 4, nota: 6.2 },
  { municipio: "Cabo de Sto. Agostinho", issMinimo: "2%", iptuIndustrial: "0.6%", incentivos: 6, nota: 7.1 },
  { municipio: "Jaboatão", issMinimo: "2%", iptuIndustrial: "0.5%", incentivos: 8, nota: 7.8 },
  { municipio: "Recife", issMinimo: "2%", iptuIndustrial: "1.2%", incentivos: 12, nota: 8.5 },
  { municipio: "Goiana", issMinimo: "2%", iptuIndustrial: "0.4%", incentivos: 5, nota: 6.8 },
];

export function IncentivosFiscais() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Receipt className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">4</p>
          <p className="text-sm text-muted-foreground">Políticas Ativas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Gift className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">1.986</p>
          <p className="text-sm text-muted-foreground">Empresas Beneficiadas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <TrendingDown className="mx-auto h-8 w-8 text-destructive mb-2" />
          <p className="text-2xl font-bold text-foreground">R$ 19,5M</p>
          <p className="text-sm text-muted-foreground">Renúncia Fiscal/Ano</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">5</p>
          <p className="text-sm text-muted-foreground">Novas Propostas</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="atuais">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="atuais">Políticas Atuais</TabsTrigger>
          <TabsTrigger value="propostas">Novas Propostas</TabsTrigger>
          <TabsTrigger value="comparativo">Comparativo PE</TabsTrigger>
        </TabsList>

        <TabsContent value="atuais" className="space-y-4">
          {politicasAtuais.map(p => (
            <Card key={p.politica}>
              <CardContent className="pt-6 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground">{p.politica}</p>
                  <Badge>{p.status}</Badge>
                </div>
                <Progress value={p.efetividade} className="h-2" />
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>Beneficiários: {p.beneficiarios.toLocaleString()}</span>
                  <span>Impacto fiscal: {p.impactoFiscal}</span>
                  <span>Efetividade: {p.efetividade}%</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="propostas" className="space-y-4">
          {propostasNovas.map(p => (
            <Card key={p.proposta}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{p.proposta}</CardTitle>
                  <Badge variant={p.prioridade === "Alta" ? "default" : "secondary"}>{p.prioridade}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p><span className="font-medium text-foreground">Justificativa:</span> <span className="text-muted-foreground">{p.justificativa}</span></p>
                <p><span className="font-medium text-foreground">Público-alvo:</span> <span className="text-muted-foreground">{p.publicoAlvo}</span></p>
                <p><span className="font-medium text-foreground">Impacto estimado:</span> <span className="text-muted-foreground">{p.impactoEstimado}</span></p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="comparativo" className="space-y-4">
          <Card><CardHeader><CardTitle>Comparativo de Incentivos — Municípios de PE</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Município</TableHead>
                  <TableHead>ISS Mínimo</TableHead>
                  <TableHead>IPTU Industrial</TableHead>
                  <TableHead className="text-right">Nº Incentivos</TableHead>
                  <TableHead className="text-right">Nota Competitividade</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {comparativoPE.map(m => (
                    <TableRow key={m.municipio} className={m.municipio === "Ipojuca" ? "bg-primary/5" : ""}>
                      <TableCell className="font-medium">{m.municipio}</TableCell>
                      <TableCell>{m.issMinimo}</TableCell>
                      <TableCell>{m.iptuIndustrial}</TableCell>
                      <TableCell className="text-right">{m.incentivos}</TableCell>
                      <TableCell className="text-right font-bold">{m.nota}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-sm text-muted-foreground mt-4">
                Ipojuca tem a menor nota de competitividade fiscal (6.2) entre os municípios industriais de PE, 
                com apenas 4 incentivos ativos contra 12 de Recife e 8 de Jaboatão.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
