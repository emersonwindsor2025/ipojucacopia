import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CBOBadge } from "@/components/CBOCombobox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Search, Users, UserCheck, GraduationCap, Briefcase, User, Brain, Eye, UserPlus, FileUp, Pencil } from "lucide-react";
import { CadastrarCandidatoDialog } from "./CadastrarCandidatoDialog";
import { EditarCandidatoDialog } from "./EditarCandidatoDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ImportarCurriculo } from "@/components/ImportarCurriculo";
import { CandidatoPerfilCompleto } from "./CandidatoPerfilCompleto";

export function CandidatosPanel() {
  const [search, setSearch] = useState("");
  const [filterArea, setFilterArea] = useState("todas");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [filterOrigem, setFilterOrigem] = useState("todas");
  const [filterAcao, setFilterAcao] = useState("todas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openCadastro, setOpenCadastro] = useState(false);
  const [openImportar, setOpenImportar] = useState(false);
  const [openEditar, setOpenEditar] = useState(false);

  const { data: candidatos = [] } = useQuery({
    queryKey: ["sec-candidatos-panel"],
    queryFn: async () => {
      const PAGE_SIZE = 1000;
      let all: any[] = [];
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from("candidatos")
          .select("*")
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
      }
      return all;
    },
  });

  const { data: perfis = [] } = useQuery({
    queryKey: ["sec-perfis-comportamentais"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfis_comportamentais")
        .select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: acoes = [] } = useQuery({
    queryKey: ["sec-acoes-mutirao-filter"],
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
    const map: Record<string, any> = {};
    perfis.forEach((p: any) => { map[p.candidato_id] = p; });
    return map;
  }, [perfis]);

  const areas = useMemo(() => {
    const set = new Set<string>();
    candidatos.forEach((c: any) => { if (c.area_atuacao_desejada) set.add(c.area_atuacao_desejada); });
    return Array.from(set).sort();
  }, [candidatos]);

  const origens = useMemo(() => {
    const set = new Set<string>();
    candidatos.forEach((c: any) => { if (c.origem_cadastro) set.add(c.origem_cadastro); });
    return Array.from(set).sort();
  }, [candidatos]);

  const filtered = useMemo(() => {
    let list = candidatos.filter((c: any) => c.status !== "inativo");
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((c: any) =>
        c.nome_completo.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.area_atuacao_desejada ?? "").toLowerCase().includes(q)
      );
    }
    if (filterArea !== "todas") list = list.filter((c: any) => c.area_atuacao_desejada === filterArea);
    if (filterStatus === "com_perfil") list = list.filter((c: any) => perfilMap[c.id]);
    if (filterStatus === "sem_perfil") list = list.filter((c: any) => !perfilMap[c.id]);
    if (filterOrigem !== "todas") list = list.filter((c: any) => c.origem_cadastro === filterOrigem);
    if (filterAcao !== "todas") {
      if (filterAcao === "sem_acao") list = list.filter((c: any) => !c.acao_mutirao_id);
      else list = list.filter((c: any) => c.acao_mutirao_id === filterAcao);
    }
    return list;
  }, [candidatos, search, filterArea, filterStatus, filterOrigem, filterAcao, perfilMap]);

  const selected = selectedId ? candidatos.find((c: any) => c.id === selectedId) : null;
  const selectedPerfil = selectedId ? perfilMap[selectedId] : null;

  const initials = (name: string) =>
    (name || "?").split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();

  const comPerfil = candidatos.filter((c: any) => perfilMap[c.id]).length;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold">Candidatos</h2>
          <p className="text-sm text-muted-foreground">{candidatos.length} candidatos cadastrados</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setOpenImportar(true)} className="gap-2">
            <FileUp className="h-4 w-4" />
            Importar currículo (PDF/Imagem)
          </Button>
          <Button onClick={() => setOpenCadastro(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Cadastrar candidato
          </Button>
        </div>
      </div>

      <CadastrarCandidatoDialog open={openCadastro} onOpenChange={setOpenCadastro} />

      <Dialog open={openImportar} onOpenChange={setOpenImportar}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar currículo via IA</DialogTitle>
          </DialogHeader>
          <ImportarCurriculo />
        </DialogContent>
      </Dialog>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Users className="h-7 w-7 text-secondary" />
            <div>
              <p className="text-2xl font-bold">{candidatos.filter((c: any) => c.status !== "inativo").length}</p>
              <p className="text-xs text-muted-foreground">Ativos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Brain className="h-7 w-7 text-primary" />
            <div>
              <p className="text-2xl font-bold">{comPerfil}</p>
              <p className="text-xs text-muted-foreground">Com perfil comportamental</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <UserCheck className="h-7 w-7 text-accent" />
            <div>
              <p className="text-2xl font-bold">{candidatos.filter((c: any) => c.conta_ativa).length}</p>
              <p className="text-xs text-muted-foreground">Conta ativa</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome, email ou área..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterArea} onValueChange={setFilterArea}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Área" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as áreas</SelectItem>
            {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="com_perfil">Com perfil</SelectItem>
            <SelectItem value="sem_perfil">Sem perfil</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterOrigem} onValueChange={setFilterOrigem}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Origem" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as origens</SelectItem>
            {origens.map((o) => (
              <SelectItem key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(filterOrigem === "mutirao" || filterOrigem === "todas") && (
          <Select value={filterAcao} onValueChange={setFilterAcao}>
            <SelectTrigger className="w-[240px]"><SelectValue placeholder="Ação/Mutirão" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as ações</SelectItem>
              <SelectItem value="sem_acao">Sem ação vinculada</SelectItem>
              {acoes.map((a: any) => (
                <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidato</TableHead>
                  <TableHead>Área desejada</TableHead>
                  <TableHead>Escolaridade</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead className="w-16">Ver</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, 100).map((c: any) => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedId(c.id)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={c.avatar_url} />
                          <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">{initials(c.nome_completo)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{c.nome_completo}</p>
                          <p className="text-xs text-muted-foreground">{c.email ?? "Sem email"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex flex-col gap-0.5">
                        <span>{c.area_atuacao_desejada ?? "—"}</span>
                        <CBOBadge codigo={c.cbo_codigo} titulo={c.cbo_titulo} className="w-fit" />
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{(c.escolaridade ?? "—").replace(/_/g, " ")}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{c.situacao_atual ?? "—"}</Badge></TableCell>
                    <TableCell>
                      {perfilMap[c.id] ? (
                        <Badge className="bg-primary/10 text-primary text-xs">{perfilMap[c.id].perfil_primario ?? "Analisado"}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Pendente</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">Nenhum candidato encontrado</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {filtered.length > 100 && (
            <p className="text-center text-sm text-muted-foreground py-3">
              Exibindo 100 de {filtered.length}. Use o filtro para refinar.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Perfil completo do candidato */}
      <CandidatoPerfilCompleto
        open={!!selected}
        onClose={() => setSelectedId(null)}
        candidato={selected}
        perfil={selectedPerfil}
        onEdit={() => setOpenEditar(true)}
      />

      {selected && (
        <EditarCandidatoDialog open={openEditar} onOpenChange={setOpenEditar} candidato={selected} />
      )}
    </div>
  );
}

function DetailSection({ title, icon: Icon, items }: { title: string; icon: any; items: { label: string; value: any }[] }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h4 className="font-semibold text-sm">{title}</h4>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <div key={item.label}>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
            <p className="text-sm font-medium">{item.value || "—"}</p>
          </div>
        ))}
      </div>
      <Separator className="mt-3" />
    </div>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const pct = Math.min(Number(value || 0), 100);
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{pct}</span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}
