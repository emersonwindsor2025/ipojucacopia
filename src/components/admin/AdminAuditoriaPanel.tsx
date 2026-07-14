import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Shield, Users as UsersIcon } from "lucide-react";

type AcessoUser = {
  id: string;
  email: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  confirmed_at: string | null;
  roles: string[];
};

type TrilhaRow = {
  id: string;
  user_id: string | null;
  email: string | null;
  acao: string;
  tabela: string;
  registro_id: string | null;
  dados_anteriores: any;
  dados_novos: any;
  criado_em: string;
};

function fmt(d: string | null) {
  if (!d) return "—";
  try { return new Date(d).toLocaleString("pt-BR"); } catch { return d; }
}

export function AdminAuditoriaPanel() {
  const [searchAcesso, setSearchAcesso] = useState("");
  const [filtroTabela, setFiltroTabela] = useState("");
  const [filtroAcao, setFiltroAcao] = useState("");

  const acessos = useQuery({
    queryKey: ["admin-auditoria-acessos"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-auditoria", {
        body: { type: "acessos", perPage: 200 },
      });
      if (error) throw error;
      return data as { users: AcessoUser[] };
    },
  });

  const trilha = useQuery({
    queryKey: ["admin-auditoria-trilha", filtroTabela, filtroAcao],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-auditoria", {
        body: { type: "trilha", limit: 200, tabela: filtroTabela || undefined, acao: filtroAcao || undefined },
      });
      if (error) throw error;
      return data as { rows: TrilhaRow[] };
    },
  });

  const usuariosFiltrados = (acessos.data?.users ?? []).filter((u) =>
    !searchAcesso || (u.email ?? "").toLowerCase().includes(searchAcesso.toLowerCase()),
  );

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">Auditoria & Acessos</h2>
      </div>

      <Tabs defaultValue="acessos" className="w-full">
        <TabsList>
          <TabsTrigger value="acessos"><UsersIcon className="h-4 w-4 mr-1" /> Acessos dos Usuários</TabsTrigger>
          <TabsTrigger value="trilha"><Shield className="h-4 w-4 mr-1" /> Trilha de Auditoria</TabsTrigger>
        </TabsList>

        <TabsContent value="acessos">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Histórico de Logins</CardTitle>
                <p className="text-sm text-muted-foreground">Último acesso, criação de conta e papéis de cada usuário.</p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Filtrar por e-mail..."
                  value={searchAcesso}
                  onChange={(e) => setSearchAcesso(e.target.value)}
                  className="w-64"
                />
                <Button variant="outline" size="icon" onClick={() => acessos.refetch()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {acessos.isLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando...</div>
              ) : acessos.error ? (
                <p className="text-sm text-destructive">Erro ao carregar acessos.</p>
              ) : (
                <div className="rounded border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>E-mail</TableHead>
                        <TableHead>Papéis</TableHead>
                        <TableHead>Último acesso</TableHead>
                        <TableHead>Criado em</TableHead>
                        <TableHead>Confirmado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {usuariosFiltrados.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.email ?? "—"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {u.roles.length === 0 ? (
                                <Badge variant="outline">sem papel</Badge>
                              ) : (
                                u.roles.map((r) => <Badge key={r} variant="secondary">{r}</Badge>)
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{fmt(u.last_sign_in_at)}</TableCell>
                          <TableCell>{fmt(u.created_at)}</TableCell>
                          <TableCell>{u.confirmed_at ? <Badge>sim</Badge> : <Badge variant="outline">não</Badge>}</TableCell>
                        </TableRow>
                      ))}
                      {usuariosFiltrados.length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nenhum usuário encontrado.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trilha">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Trilha de Auditoria</CardTitle>
                <p className="text-sm text-muted-foreground">Últimas 200 ações registradas no sistema.</p>
              </div>
              <div className="flex items-center gap-2">
                <Input placeholder="Tabela (ex: candidatos)" value={filtroTabela} onChange={(e) => setFiltroTabela(e.target.value)} className="w-48" />
                <Input placeholder="Ação (insert/update/delete)" value={filtroAcao} onChange={(e) => setFiltroAcao(e.target.value)} className="w-48" />
                <Button variant="outline" size="icon" onClick={() => trilha.refetch()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {trilha.isLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando...</div>
              ) : trilha.error ? (
                <p className="text-sm text-destructive">Erro ao carregar trilha.</p>
              ) : (
                <div className="rounded border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Quando</TableHead>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Ação</TableHead>
                        <TableHead>Tabela</TableHead>
                        <TableHead>Registro</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(trilha.data?.rows ?? []).map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="whitespace-nowrap">{fmt(r.criado_em)}</TableCell>
                          <TableCell className="text-sm">{r.email ?? r.user_id ?? "—"}</TableCell>
                          <TableCell><Badge variant="secondary">{r.acao}</Badge></TableCell>
                          <TableCell className="font-mono text-xs">{r.tabela}</TableCell>
                          <TableCell className="font-mono text-xs">{r.registro_id ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                      {(trilha.data?.rows ?? []).length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nenhum registro.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}