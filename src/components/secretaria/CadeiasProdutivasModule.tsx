import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link2, ArrowRight } from "lucide-react";

const cadeias = [
  {
    nome: "Cadeia Petroquímica & Energia",
    ancora: "Refinaria Clara Camarão (Petrobras)",
    elos: ["Fornecedores de insumos químicos", "Manutenção industrial", "Logística portuária", "Serviços ambientais"],
    empresas: 187,
    empregos: 14200,
    gargalos: ["Dependência de importação de catalisadores", "Falta de mão de obra técnica local em soldagem e instrumentação"],
    potencial: "Polo de manutenção industrial com certificação internacional",
  },
  {
    nome: "Cadeia Naval & Offshore",
    ancora: "Estaleiro Atlântico Sul",
    elos: ["Caldeiraria", "Pintura industrial", "Usinagem", "Fornecimento de aço", "Projetos de engenharia"],
    empresas: 98,
    empregos: 5600,
    gargalos: ["Ociosidade do estaleiro", "Qualificação em soldagem naval TIG/MIG"],
    potencial: "Reativação com contratos de descomissionamento offshore",
  },
  {
    nome: "Cadeia do Turismo",
    ancora: "Porto de Galinhas",
    elos: ["Hotelaria", "Gastronomia", "Artesanato", "Transporte turístico", "Mergulho/Esportes náuticos"],
    empresas: 534,
    empregos: 3800,
    gargalos: ["Sazonalidade (60% da receita em 4 meses)", "Informalidade de guias e ambulantes"],
    potencial: "Turismo de experiência e ecoturismo em Maracaípe/Serrambi",
  },
  {
    nome: "Cadeia Agroindustrial",
    ancora: "Usinas de cana-de-açúcar",
    elos: ["Produção de cachaça artesanal", "Biocombustíveis", "Alimentação animal", "Fertilizantes orgânicos"],
    empresas: 176,
    empregos: 2400,
    gargalos: ["Mecanização insuficiente", "Ausência de cooperativas formalizadas"],
    potencial: "Cachaça artesanal com IG (Indicação Geográfica) + biogás",
  },
  {
    nome: "Cadeia da Construção Civil",
    ancora: "Expansão imobiliária litoral sul",
    elos: ["Cerâmicas", "Esquadrias", "Materiais de construção", "Arquitetura", "Decoração"],
    empresas: 312,
    empregos: 2100,
    gargalos: ["Falta de centros de formação em acabamento e design", "Informalidade"],
    potencial: "Cluster de construção sustentável com selo verde",
  },
];

const encadeamentoData = cadeias.map(c => ({
  name: c.nome.substring(0, 18) + "…",
  empresas: c.empresas,
  empregos: c.empregos,
}));

export function CadeiasProdutivasModule() {
  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6 text-center">
          <Link2 className="mx-auto h-8 w-8 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">5</p>
          <p className="text-sm text-muted-foreground">Cadeias Identificadas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <p className="text-2xl font-bold text-foreground">1.307</p>
          <p className="text-sm text-muted-foreground">Empresas nas Cadeias</p>
        </CardContent></Card>
        <Card><CardContent className="pt-6 text-center">
          <p className="text-2xl font-bold text-foreground">28.100</p>
          <p className="text-sm text-muted-foreground">Empregos Vinculados</p>
        </CardContent></Card>
      </div>

      <Card><CardHeader><CardTitle>Empresas e Empregos por Cadeia</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={encadeamentoData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Bar yAxisId="left" dataKey="empresas" fill="hsl(var(--primary))" name="Empresas" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="empregos" fill="#10b981" name="Empregos" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="0">
        <TabsList className="flex flex-wrap h-auto gap-1">
          {cadeias.map((c, i) => (
            <TabsTrigger key={i} value={String(i)}>{c.nome.split(" ")[2] || c.nome.split(" ")[0]}</TabsTrigger>
          ))}
        </TabsList>
        {cadeias.map((c, i) => (
          <TabsContent key={i} value={String(i)} className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{c.nome}</CardTitle>
                  <Badge>{c.empresas} empresas</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Empresa-Âncora</p>
                  <p className="text-sm text-muted-foreground">{c.ancora}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-2">Elos da Cadeia</p>
                  <div className="flex flex-wrap gap-2">
                    {c.elos.map((elo, j) => (
                      <span key={j} className="flex items-center gap-1">
                        <Badge variant="outline">{elo}</Badge>
                        {j < c.elos.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground mb-1">Gargalos</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {c.gargalos.map((g, j) => <li key={j}>• {g}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground mb-1">Potencial Estratégico</p>
                    <p className="text-sm text-muted-foreground">{c.potencial}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
