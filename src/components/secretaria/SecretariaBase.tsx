import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, GraduationCap, Rocket, Shield, Users, UserCheck, Clock, MailX, Link2, Copy, FileUp, Building2, Calendar, CalendarDays, CalendarRange, Search } from "lucide-react";
import { ImportarCurriculo } from "@/components/ImportarCurriculo";
import { CadastrarEmpresaDialog } from "@/components/secretaria/CadastrarEmpresaDialog";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { toast } from "sonner";

const CHART_COLORS = ["hsl(207,64%,28%)", "hsl(27,80%,52%)", "hsl(164,78%,23%)", "hsl(0,84%,60%)", "hsl(210,20%,45%)", "hsl(207,64%,45%)", "hsl(27,80%,65%)"];

const DOMAIN = typeof window !== "undefined" ? window.location.origin : "";

type FilterType = "todos" | "ativa" | "aguardando" | "sem_email";

export function SecretariaBase() {
  const [filter, setFilter] = useState<FilterType>("todos");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [incluirInativos, setIncluirInativos] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showEmpresa, setShowEmpresa] = useState(false);
  const [filterArea, setFilterArea] = useState("todas");
  const [filterPerfil, setFilterPerfil] = useState("todos");
  const [filterOrigem, setFilterOrigem] = useState("todas");
  const [filterAcao, setFilterAcao] = useState("todas");

  const { data: candidatos } = useQuery({
    queryKey: ["sec-base-candidatos"],
    queryFn: async () => {
      // Paginate to get all records (Supabase limits to 1000 per query)
      const PAGE_SIZE = 1000;
      let allData: any[] = [];
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from("candidatos")
          .select("*")
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        allData = allData.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
      }
      return allData;
    },
  });

  const { data: perfis = [] } = useQuery({
    queryKey: ["sec-base-perfis-comportamentais"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfis_comportamentais")
        .select("candidato_id");
      if (error) throw error;
      return data;
    },
  });

  const { data: acoes = [] } = useQuery({
    queryKey: ["sec-base-acoes-mutirao"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("acoes_mutirao")
        .select("id, nome")
        .order("data_inicio", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const perfilMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    (perfis as any[]).forEach((p) => { map[p.candidato_id] = true; });
    return map;
  }, [perfis]);

  const areas = useMemo(() => {
    const set = new Set<string>();
    (candidatos ?? []).forEach((c: any) => { if (c.area_atuacao_desejada) set.add(c.area_atuacao_desejada); });
    return Array.from(set).sort();
  }, [candidatos]);

  const origens = useMemo(() => {
    const set = new Set<string>();
    (candidatos ?? []).forEach((c: any) => { if (c.origem_cadastro) set.add(c.origem_cadastro); });
    return Array.from(set).sort();
  }, [candidatos]);

  const activeCandidatos = useMemo(
    () => (incluirInativos ? candidatos : candidatos?.filter((c) => c.status !== "inativo")) ?? [],
    [candidatos, incluirInativos]
  );

  // Activation counters
  const totalBase = activeCandidatos.length;
  const contaAtiva = activeCandidatos.filter((c) => (c as any).conta_ativa === true).length;
  const aguardando = activeCandidatos.filter((c) => !(c as any).conta_ativa && c.email).length;
  const semEmail = activeCandidatos.filter((c) => !c.email).length;

  // New registrations counters
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const cadastrosDia = activeCandidatos.filter((c) => {
    const d = c.criado_em ? new Date(c.criado_em) : null;
    return d && d >= startOfDay;
  }).length;
  const cadastrosSemana = activeCandidatos.filter((c) => {
    const d = c.criado_em ? new Date(c.criado_em) : null;
    return d && d >= startOfWeek;
  }).length;
  const cadastrosMes = activeCandidatos.filter((c) => {
    const d = c.criado_em ? new Date(c.criado_em) : null;
    return d && d >= startOfMonth;
  }).length;

  // Filtered list for activation table
  const filteredForTable = useMemo(() => {
    let list = activeCandidatos;
    if (filter === "ativa") list = list.filter((c) => (c as any).conta_ativa === true);
    else if (filter === "aguardando") list = list.filter((c) => !(c as any).conta_ativa && c.email);
    else if (filter === "sem_email") list = list.filter((c) => !c.email);

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.nome_completo.toLowerCase().includes(q) ||
          (c.email ?? "").toLowerCase().includes(q) ||
          (c.area_atuacao_desejada ?? "").toLowerCase().includes(q)
      );
    }
    if (filterArea !== "todas") list = list.filter((c: any) => c.area_atuacao_desejada === filterArea);
    if (filterPerfil === "com_perfil") list = list.filter((c: any) => perfilMap[c.id]);
    if (filterPerfil === "sem_perfil") list = list.filter((c: any) => !perfilMap[c.id]);
    if (filterOrigem !== "todas") list = list.filter((c: any) => c.origem_cadastro === filterOrigem);
    if (filterAcao !== "todas") {
      if (filterAcao === "sem_acao") list = list.filter((c: any) => !c.acao_mutirao_id);
      else list = list.filter((c: any) => c.acao_mutirao_id === filterAcao);
    }
    return list.sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
  }, [activeCandidatos, filter, search, filterArea, filterPerfil, filterOrigem, filterAcao, perfilMap]);

  // Escolaridade distribution
  const escolaridadeMap: Record<string, number> = {};
  activeCandidatos.forEach((c) => {
    const key = c.escolaridade || "Não informado";
    escolaridadeMap[key] = (escolaridadeMap[key] || 0) + 1;
  });
  const escolaridadeData = Object.entries(escolaridadeMap)
    .map(([name, value]) => ({ name: name.replace(/_/g, " "), value }))
    .sort((a, b) => b.value - a.value);

  // Top 5 areas
  const areaMap: Record<string, number> = {};
  activeCandidatos.forEach((c) => {
    const key = c.area_atuacao_desejada || "Não informado";
    areaMap[key] = (areaMap[key] || 0) + 1;
  });
  const areaData = Object.entries(areaMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  // Counters
  const querCursos = activeCandidatos.filter((c) => c.interesse_curso).length;
  const querEmpreender = activeCandidatos.filter((c) => c.quer_empreender).length;
  const pcd = activeCandidatos.filter((c) => c.is_pcd).length;

  const daysSince = (dateStr: string | null) => {
    if (!dateStr) return 0;
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  };

  const generateLink = (email: string) => `${DOMAIN}/ativar-conta?email=${encodeURIComponent(email)}`;

  const generateMessage = (name: string, link: string) =>
    `Olá ${name}! 👋\nSeu cadastro na HubConecta está pronto.\nAcesse o link abaixo, crie sua senha e veja as vagas disponíveis em Ipojuca:\n\n${link}\n\nQualquer dúvida, estamos aqui! 🤝\nSecretaria de Trabalho — Prefeitura de Ipojuca`;

  const copyLink = (c: any) => {
    const link = generateLink(c.email);
    const msg = generateMessage(c.como_chamar || c.nome_completo, link);
    navigator.clipboard.writeText(msg);
    toast.success("Link e mensagem copiados!");
  };

  const exportBulkLinks = () => {
    const selected = filteredForTable.filter((c) => selectedIds.has(c.id));
    if (!selected.length) {
      toast.error("Selecione ao menos um candidato");
      return;
    }
    const lines = selected.map((c) => {
      const link = generateLink(c.email!);
      return `${c.nome_completo}\n${generateMessage(c.como_chamar || c.nome_completo, link)}\n---`;
    });
    const blob = new Blob([lines.join("\n\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `links_ativacao_hubconecta_${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${selected.length} links exportados!`);
  };

  const exportCSV = () => {
    if (!activeCandidatos.length) { toast.error("Nenhum dado para exportar"); return; }
    const headers = ["Nome", "Email", "Telefone", "Escolaridade", "Situação", "Área desejada", "PCD", "MEI", "Quer empreender", "Interesse curso", "Skills", "Canal preferido", "Conta ativa"];
    const rows = activeCandidatos.map((c) => [
      c.nome_completo, c.email ?? "", c.telefone ?? "", c.escolaridade ?? "", c.situacao_atual ?? "",
      c.area_atuacao_desejada ?? "", c.is_pcd ? "Sim" : "Não", c.tem_mei ? "Sim" : "Não",
      c.quer_empreender ? "Sim" : "Não", c.interesse_curso ? "Sim" : "Não",
      (c.skills ?? []).join("; "), c.canal_preferido ?? "", (c as any).conta_ativa ? "Sim" : "Não",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map((v) => `"${v}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candidatos_hubconecta_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado!");
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredForTable.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredForTable.map((c) => c.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-bold">Painel de Base</h2>
          <p className="text-sm text-muted-foreground">{totalBase} candidatos na base</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Checkbox id="incluir-inativos" checked={incluirInativos} onCheckedChange={(v) => setIncluirInativos(!!v)} />
            <label htmlFor="incluir-inativos" className="text-sm text-muted-foreground cursor-pointer">Incluir inativos</label>
          </div>
          <Button variant="outline" onClick={() => setShowImport(!showImport)}>
            <FileUp className="mr-1 h-4 w-4" /> Importar CV
          </Button>
          <Button variant="outline" onClick={() => setShowEmpresa(true)}>
            <Building2 className="mr-1 h-4 w-4" /> Cadastrar empresa
          </Button>
          <Button variant="outline" onClick={exportCSV}>
            <Download className="mr-1 h-4 w-4" /> Exportar CSV
          </Button>
        </div>
      </div>

      <CadastrarEmpresaDialog open={showEmpresa} onOpenChange={setShowEmpresa} />

      {showImport && (
        <ImportarCurriculo onComplete={() => setShowImport(false)} />
      )}

      {/* Activation Status */}
      <div>
        <h3 className="text-base font-semibold mb-3">Status de ativação</h3>
        <div className="grid gap-4 sm:grid-cols-4">
          <Card className="cursor-pointer hover:ring-2 ring-secondary transition" onClick={() => setFilter("todos")}>
            <CardContent className="flex items-center gap-3 p-4">
              <Users className="h-7 w-7 text-secondary" />
              <div>
                <p className="text-2xl font-bold">{totalBase}</p>
                <p className="text-xs text-muted-foreground">Total na base</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-2 ring-secondary transition" onClick={() => setFilter("ativa")}>
            <CardContent className="flex items-center gap-3 p-4">
              <UserCheck className="h-7 w-7 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{contaAtiva}</p>
                <p className="text-xs text-muted-foreground">Conta ativa</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-2 ring-secondary transition" onClick={() => setFilter("aguardando")}>
            <CardContent className="flex items-center gap-3 p-4">
              <Clock className="h-7 w-7 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold">{aguardando}</p>
                <p className="text-xs text-muted-foreground">Aguardando ativação</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-2 ring-secondary transition" onClick={() => setFilter("sem_email")}>
            <CardContent className="flex items-center gap-3 p-4">
              <MailX className="h-7 w-7 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{semEmail}</p>
                <p className="text-xs text-muted-foreground">Sem e-mail</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Novos cadastros */}
      <div>
        <h3 className="text-base font-semibold mb-3">Novos cadastros</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <Calendar className="h-7 w-7 text-primary" />
              <div>
                <p className="text-2xl font-bold">{cadastrosDia}</p>
                <p className="text-xs text-muted-foreground">Hoje</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <CalendarRange className="h-7 w-7 text-accent" />
              <div>
                <p className="text-2xl font-bold">{cadastrosSemana}</p>
                <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <CalendarDays className="h-7 w-7 text-secondary" />
              <div>
                <p className="text-2xl font-bold">{cadastrosMes}</p>
                <p className="text-xs text-muted-foreground">Este mês</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Activation Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-base">
              {filter === "todos" ? "Todos os candidatos" : filter === "ativa" ? "Contas ativas" : filter === "aguardando" ? "Aguardando ativação" : "Sem e-mail"}
            </CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="w-64 pl-9" placeholder="Buscar por nome, email ou área..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={filterArea} onValueChange={setFilterArea}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="Área" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as áreas</SelectItem>
                  {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterPerfil} onValueChange={setFilterPerfil}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="com_perfil">Com perfil</SelectItem>
                  <SelectItem value="sem_perfil">Sem perfil</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterOrigem} onValueChange={setFilterOrigem}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="Origem" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as origens</SelectItem>
                  {origens.map((o) => (
                    <SelectItem key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(filterOrigem === "mutirao" || filterOrigem === "todas") && (
                <Select value={filterAcao} onValueChange={setFilterAcao}>
                  <SelectTrigger className="w-[200px]"><SelectValue placeholder="Ação/Mutirão" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as ações</SelectItem>
                    <SelectItem value="sem_acao">Sem ação vinculada</SelectItem>
                    {(acoes as any[]).map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {filter === "aguardando" && selectedIds.size > 0 && (
                <Button size="sm" variant="outline" onClick={exportBulkLinks}>
                  <Link2 className="mr-1 h-4 w-4" /> Gerar links em lote ({selectedIds.size})
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {filter === "aguardando" && (
                    <TableHead className="w-10">
                      <Checkbox checked={selectedIds.size === filteredForTable.length && filteredForTable.length > 0} onCheckedChange={toggleSelectAll} />
                    </TableHead>
                  )}
                  <TableHead>Nome</TableHead>
                  <TableHead>Como chamar</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Área desejada</TableHead>
                  <TableHead>Dias na base</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-20">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredForTable.slice(0, 100).map((c) => (
                  <TableRow key={c.id}>
                    {filter === "aguardando" && (
                      <TableCell>
                        <Checkbox checked={selectedIds.has(c.id)} onCheckedChange={() => toggleSelect(c.id)} />
                      </TableCell>
                    )}
                    <TableCell className="font-medium">{c.nome_completo}</TableCell>
                    <TableCell>{c.como_chamar ?? "—"}</TableCell>
                    <TableCell className="text-sm">{c.telefone ?? "—"}</TableCell>
                    <TableCell className="text-sm">{c.area_atuacao_desejada ?? "—"}</TableCell>
                    <TableCell>{daysSince(c.criado_em)} dias</TableCell>
                    <TableCell>
                      {(c as any).conta_ativa ? (
                        <Badge className="bg-green-100 text-green-800">Ativa</Badge>
                      ) : c.email ? (
                        <Badge variant="outline" className="border-yellow-400 text-yellow-700">Aguardando</Badge>
                      ) : (
                        <Badge variant="destructive">Sem e-mail</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {c.email && !(c as any).conta_ativa && (
                        <Button size="sm" variant="ghost" onClick={() => copyLink(c)} title="Gerar link de ativação">
                          <Copy className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredForTable.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      Nenhum candidato encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {filteredForTable.length > 100 && (
            <p className="text-center text-sm text-muted-foreground py-3">
              Exibindo 100 de {filteredForTable.length} resultados. Use o filtro para refinar.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Existing analytics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <GraduationCap className="h-8 w-8 text-secondary" />
            <div>
              <p className="text-2xl font-bold">{querCursos}</p>
              <p className="text-sm text-muted-foreground">Querem cursos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <Rocket className="h-8 w-8 text-accent" />
            <div>
              <p className="text-2xl font-bold">{querEmpreender}</p>
              <p className="text-sm text-muted-foreground">Querem empreender</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">{pcd}</p>
              <p className="text-sm text-muted-foreground">PCD na base</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribuição por escolaridade</CardTitle>
          </CardHeader>
          <CardContent>
            {escolaridadeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={escolaridadeData} cx="50%" cy="50%" labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={100} dataKey="value">
                    {escolaridadeData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-muted-foreground">Sem dados</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top 5 áreas desejadas</CardTitle>
          </CardHeader>
          <CardContent>
            {areaData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={areaData} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(207,64%,28%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-muted-foreground">Sem dados</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
