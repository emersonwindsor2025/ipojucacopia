import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InteligenciaVagas } from "@/components/admin/InteligenciaVagas";
import { AdminUsuariosPanel } from "@/components/admin/AdminUsuariosPanel";
import { AdminEmpresasPanel } from "@/components/admin/AdminEmpresasPanel";
import { CboCronPanel } from "@/components/admin/CboCronPanel";
import { GeoCronPanel } from "@/components/admin/GeoCronPanel";
import { EditarVagaDialog } from "@/components/secretaria/EditarVagaDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Briefcase, Building2, BarChart3, MapPin, FileText, Download, CheckCircle2, Eye, Loader2, RefreshCw, Tag, Pencil } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mutiraoSearch, setMutiraoSearch] = useState("");
  const [mutiraoStatus, setMutiraoStatus] = useState<string>("todos");
  const [selecionado, setSelecionado] = useState<any | null>(null);
  const [aprovando, setAprovando] = useState(false);
  const [reprocessando, setReprocessando] = useState<string | null>(null);
  const [vagaEditando, setVagaEditando] = useState<any | null>(null);
  // Counts via head:true (no 1000-row limit)
  const { data: candidatosCount } = useQuery({
    queryKey: ["admin-candidatos-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("candidatos").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: vagasCount } = useQuery({
    queryKey: ["admin-vagas-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("vagas").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: empresasCount } = useQuery({
    queryKey: ["admin-empresas-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("empresas").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: rolesCount } = useQuery({
    queryKey: ["admin-roles-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("user_roles").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  // Table data (limited for display)
  const { data: candidatos } = useQuery({
    queryKey: ["admin-candidatos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("candidatos").select("id, nome_completo, email, area_atuacao_desejada, status").order("criado_em", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });

  const { data: vagas } = useQuery({
    queryKey: ["admin-vagas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vagas").select("*, empresas(nome)").order("criado_em", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: empresas } = useQuery({
    queryKey: ["admin-empresas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("*").order("criado_em", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: cadastrosMutirao } = useQuery({
    queryKey: ["admin-mutirao"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cadastros_mutirao")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const mutiraoFiltrados = (cadastrosMutirao ?? []).filter((c: any) => {
    if (mutiraoStatus !== "todos" && c.status !== mutiraoStatus) return false;
    if (!mutiraoSearch) return true;
    const q = mutiraoSearch.toLowerCase();
    return (
      c.nome?.toLowerCase().includes(q) ||
      c.cpf?.includes(q.replace(/\D/g, "")) ||
      c.protocolo?.toLowerCase().includes(q) ||
      c.telefone?.includes(q.replace(/\D/g, ""))
    );
  });

  const abrirDoc = async (path: string) => {
    const { data, error } = await supabase.storage
      .from("documentos-mutirao")
      .createSignedUrl(path, 3600);
    if (error) return alert("Erro ao abrir documento");
    window.open(data.signedUrl, "_blank");
  };

  const reprocessar = async (id: string) => {
    setReprocessando(id);
    try {
      const { error } = await supabase.functions.invoke("processar-cv-mutirao", { body: { cadastro_id: id } });
      if (error) throw error;
      toast.success("Currículo reprocessado");
      qc.invalidateQueries({ queryKey: ["admin-mutirao"] });
    } catch (e: any) {
      toast.error("Erro ao reprocessar: " + (e?.message || ""));
    } finally { setReprocessando(null); }
  };

  const aprovarExportar = async () => {
    if (!selecionado) return;
    setAprovando(true);
    try {
      const { data, error } = await supabase.functions.invoke("aprovar-cadastro-mutirao", {
        body: { cadastro_id: selecionado.id },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("Cadastro verificado e exportado para candidatos!");
      setSelecionado(null);
      qc.invalidateQueries({ queryKey: ["admin-mutirao"] });
      qc.invalidateQueries({ queryKey: ["admin-candidatos"] });
      qc.invalidateQueries({ queryKey: ["admin-candidatos-count"] });
    } catch (e: any) {
      toast.error("Erro ao aprovar: " + (e?.message || ""));
    } finally { setAprovando(false); }
  };

  const exportarCSV = () => {
    const rows = mutiraoFiltrados;
    if (!rows.length) return;
    const headers = ["protocolo","nome","cpf","telefone","email","cep","rua","numero","bairro","cidade","uf","status","ip_address","latitude","longitude","geo_accuracy","geo_source","user_agent","created_at"];
    const csv = [
      headers.join(","),
      ...rows.map((r: any) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cadastros-mutirao-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = [
    { icon: Users, label: "Candidatos", value: candidatosCount ?? 0, color: "text-primary" },
    { icon: Briefcase, label: "Vagas", value: vagasCount ?? 0, color: "text-secondary" },
    { icon: Building2, label: "Empresas", value: empresasCount ?? 0, color: "text-accent" },
    { icon: BarChart3, label: "Usuários", value: rolesCount ?? 0, color: "text-foreground" },
  ];

  return (
    <div className="flex flex-col">
      <main className="flex-1 py-8">
        <div className="container">
          <h1 className="mb-6 text-2xl font-bold">Painel Administrativo</h1>

          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <Card key={s.label}>
                <CardContent className="flex items-center gap-4 p-6">
                  <s.icon className={`h-10 w-10 ${s.color}`} />
                  <div>
                    <p className="text-3xl font-bold">{s.value}</p>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="mb-8">
            <CardHeader className="flex flex-row items-center justify-between py-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Mapa de Impacto
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => navigate("/secretaria/geohub")}>
                Ver mapa completo
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[300px] w-full bg-muted flex items-center justify-center rounded-b-lg overflow-hidden relative">
                <iframe
                  src="https://www.openstreetmap.org/export/embed.html?bbox=-35.15,-8.50,-34.90,-8.30&layer=mapnik"
                  className="w-full h-full border-0"
                  title="Mapa de Ipojuca"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card/60 to-transparent pointer-events-none" />
                <p className="absolute bottom-3 left-3 text-xs text-muted-foreground">Região de Ipojuca / Suape</p>
              </div>
            </CardContent>
          </Card>


          <Tabs defaultValue="candidatos">
            <TabsList className="mb-6 flex w-full flex-wrap h-auto justify-start">
              <TabsTrigger value="candidatos">Candidatos</TabsTrigger>
              <TabsTrigger value="vagas">Vagas</TabsTrigger>
              <TabsTrigger value="empresas">Empresas</TabsTrigger>
              <TabsTrigger value="usuarios">Usuários</TabsTrigger>
              <TabsTrigger value="mutirao">Mutirão Suape</TabsTrigger>
              <TabsTrigger value="intel">Inteligência de Vagas</TabsTrigger>
              <TabsTrigger value="cbo-cron">Cron CBO</TabsTrigger>
              <TabsTrigger value="geo-cron">Cron Geo</TabsTrigger>
            </TabsList>

            <TabsContent value="candidatos">
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidatos?.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.nome_completo}</TableCell>
                        <TableCell>{c.email}</TableCell>
                        <TableCell>{c.area_atuacao_desejada || "—"}</TableCell>
                        <TableCell><Badge variant={c.status === "ativo" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="vagas">
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vagas?.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.titulo}</TableCell>
                        <TableCell>{(v.empresas as any)?.nome}</TableCell>
                        <TableCell>{v.area || "—"}</TableCell>
                        <TableCell><Badge variant={v.status === "aberta" ? "default" : "secondary"}>{v.status}</Badge></TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" onClick={() => setVagaEditando(v)}>
                            <Pencil className="h-4 w-4 mr-1" /> Editar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!vagas?.length && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Nenhuma vaga cadastrada
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="empresas">
              <AdminEmpresasPanel />
            </TabsContent>

            <TabsContent value="usuarios">
              <AdminUsuariosPanel />
            </TabsContent>

            <TabsContent value="mutirao">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
                  <CardTitle className="text-base">
                    Cadastros do Mutirão Suape ({mutiraoFiltrados.length})
                  </CardTitle>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Input
                      placeholder="Buscar nome, CPF, protocolo, telefone..."
                      value={mutiraoSearch}
                      onChange={(e) => setMutiraoSearch(e.target.value)}
                      className="w-72"
                    />
                    <select
                      value={mutiraoStatus}
                      onChange={(e) => setMutiraoStatus(e.target.value)}
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="todos">Todos os status</option>
                      <option value="aguardando_verificacao">Aguardando verificação</option>
                      <option value="verificado">Verificado</option>
                      <option value="rejeitado">Rejeitado</option>
                    </select>
                    <Button size="sm" variant="outline" onClick={exportarCSV}>
                      <Download className="mr-2 h-4 w-4" /> CSV
                    </Button>
                  </div>
                </CardHeader>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Protocolo</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>CPF</TableHead>
                        <TableHead>Telefone</TableHead>
                        <TableHead>Cidade/UF</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>CV IA</TableHead>
                        <TableHead>IP</TableHead>
                        <TableHead>Localização</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mutiraoFiltrados.map((c: any) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-mono text-xs">{c.protocolo}</TableCell>
                          <TableCell className="font-medium">{c.nome}</TableCell>
                          <TableCell className="font-mono text-xs" title={c.cpf}>***.***.{String(c.cpf).slice(8, 11)}-{String(c.cpf).slice(11, 13)}</TableCell>
                          <TableCell>{c.telefone}</TableCell>
                          <TableCell>{c.cidade}/{c.uf}</TableCell>
                          <TableCell>
                            <Badge variant={c.status === "verificado" ? "default" : c.status === "rejeitado" ? "destructive" : "secondary"}>
                              {c.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              c.extracao_status === "concluido" ? "default" :
                              c.extracao_status === "erro" ? "destructive" :
                              c.extracao_status === "processando" ? "secondary" : "outline"
                            }>
                              {c.extracao_status || "pendente"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{c.ip_address || "—"}</TableCell>
                          <TableCell className="text-xs">
                            {c.latitude != null && c.longitude != null ? (
                              <a
                                href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`}
                                target="_blank" rel="noreferrer"
                                className="text-primary underline font-mono"
                                title={`${c.geo_source || "?"}${c.geo_accuracy ? ` ±${Math.round(c.geo_accuracy)}m` : ""}`}
                              >
                                {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                              </a>
                            ) : "—"}
                          </TableCell>
                          <TableCell className="text-xs">{new Date(c.created_at).toLocaleString("pt-BR")}</TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              <Button size="sm" variant="outline" title="Ver dados extraídos / verificar" onClick={() => {
                                setSelecionado(c);
                                // LGPD Art. 37 — registra acesso a dados sensíveis (CPF/RG)
                                supabase.rpc('log_audit_event', {
                                  _acao: 'VIEW_SENSITIVE',
                                  _tabela: 'cadastros_mutirao',
                                  _registro_id: c.id,
                                  _dados_anteriores: null,
                                  _dados_novos: { campos: ['cpf','rg','telefone','data_nascimento'] } as any,
                                }).then(() => {}, () => {});
                              }}>
                                <Eye className="h-4 w-4" /> Verificar
                              </Button>
                              {(c.extracao_status === "erro" || c.extracao_status === "pendente" || !c.dados_extraidos) && c.curriculo_url && (
                                <Button size="sm" variant="ghost" title="Reprocessar IA" disabled={reprocessando === c.id} onClick={() => reprocessar(c.id)}>
                                  {reprocessando === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {mutiraoFiltrados.length === 0 && (
                        <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Nenhum cadastro encontrado</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="intel">
              <InteligenciaVagas />
            </TabsContent>

            <TabsContent value="cbo-cron">
              <CboCronPanel />
            </TabsContent>

            <TabsContent value="geo-cron">
              <GeoCronPanel />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Dialog open={!!selecionado} onOpenChange={(o) => !o && setSelecionado(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Verificação · {selecionado?.protocolo}</DialogTitle>
          </DialogHeader>
          {selecionado && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold mb-1">Cadastro do formulário</p>
                    <div className="space-y-1 text-muted-foreground">
                    <p><b>Nome:</b> {selecionado.nome}</p>
                    <p><b>CPF:</b> ***.{String(selecionado.cpf).slice(3, 6)}.{String(selecionado.cpf).slice(6, 9)}-{String(selecionado.cpf).slice(9, 11)}</p>
                    <p><b>Telefone:</b> {selecionado.telefone}</p>
                    <p><b>Email:</b> {selecionado.email || "—"}</p>
                    <p><b>Endereço:</b> {selecionado.rua}, {selecionado.numero} — {selecionado.bairro}, {selecionado.cidade}/{selecionado.uf}</p>
                  </div>
                </div>
                <div>
                  <p className="font-semibold mb-1">Dados extraídos do currículo (IA)</p>
                  {selecionado.extracao_status === "processando" && (
                    <p className="text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Processando...</p>
                  )}
                  {selecionado.extracao_status === "erro" && (
                    <p className="text-destructive text-xs">Erro: {selecionado.extracao_erro}</p>
                  )}
                  {selecionado.dados_extraidos ? (
                    <div className="space-y-1 text-muted-foreground">
                      <p><b>Nome:</b> {selecionado.dados_extraidos.nome_completo || "—"}</p>
                      <p><b>Email:</b> {selecionado.dados_extraidos.email || "—"}</p>
                      <p><b>Telefone:</b> {selecionado.dados_extraidos.telefone || "—"}</p>
                      <p><b>Nascimento:</b> {selecionado.dados_extraidos.data_nascimento || "—"}</p>
                      <p><b>Escolaridade:</b> {selecionado.dados_extraidos.escolaridade || "—"}</p>
                      <p><b>Área desejada:</b> {selecionado.dados_extraidos.area_atuacao_desejada || "—"}</p>
                      <p><b>Experiência:</b> {selecionado.dados_extraidos.experiencia_profissional || "—"}</p>
                      <p><b>Skills:</b> {(selecionado.dados_extraidos.skills || []).join(", ") || "—"}</p>
                      <p><b>CNH:</b> {selecionado.dados_extraidos.cnh || "—"} · <b>Idioma:</b> {selecionado.dados_extraidos.idioma || "—"} · <b>PCD:</b> {selecionado.dados_extraidos.is_pcd ? "Sim" : "Não"}</p>
                    </div>
                  ) : selecionado.extracao_status !== "processando" && (
                    <p className="text-muted-foreground italic">Sem dados extraídos ainda.</p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 flex-wrap pt-2 border-t">
                {selecionado.curriculo_url && (
                  <Button size="sm" variant="outline" onClick={() => abrirDoc(selecionado.curriculo_url)}>
                    <FileText className="h-4 w-4" /> Ver currículo
                  </Button>
                )}
                {selecionado.doc_identidade_url && (
                  <Button size="sm" variant="outline" onClick={() => abrirDoc(selecionado.doc_identidade_url)}>
                    <FileText className="h-4 w-4" /> Identidade
                  </Button>
                )}
                {selecionado.comprovante_residencia_url && (
                  <Button size="sm" variant="outline" onClick={() => abrirDoc(selecionado.comprovante_residencia_url)}>
                    <FileText className="h-4 w-4" /> Comprovante
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => reprocessar(selecionado.id)} disabled={reprocessando === selecionado.id}>
                  {reprocessando === selecionado.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Reprocessar IA
                </Button>
              </div>

              {selecionado.candidato_id && (
                <div className="rounded-md bg-muted p-3 text-xs">
                  ✅ Já exportado para candidatos. ID: <span className="font-mono">{selecionado.candidato_id}</span>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelecionado(null)}>Fechar</Button>
            <Button
              onClick={aprovarExportar}
              disabled={aprovando || !selecionado || !!selecionado?.candidato_id}
              className="gap-2"
            >
              {aprovando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Verificar e exportar para candidatos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <EditarVagaDialog
        open={!!vagaEditando}
        onOpenChange={(o) => !o && setVagaEditando(null)}
        vaga={vagaEditando}
        empresas={empresas}
      />
    </div>
  );
}
