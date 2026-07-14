import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ImportarCurriculo } from "@/components/ImportarCurriculo";
import { MatchesIA } from "@/components/candidato/MatchesIA";
import { EmpregabilidadeCard } from "@/components/candidato/EmpregabilidadeCard";
import { EADHub } from "@/components/candidato/EADHub";
import { CoachCard } from "@/components/candidato/CoachCard";
import { CBOBadge } from "@/components/CBOCombobox";
import { CurriculoImprimivel } from "@/components/candidato/CurriculoImprimivel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  User, Briefcase, FileText, Search, Bell, Star,
  BookOpen, TrendingUp, Camera, X, MapPin, Clock, FileUp, Sparkles, GraduationCap, Printer
} from "lucide-react";
import { toast } from "sonner";

const ETAPAS = ["inscrito", "analise", "entrevista", "encaminhado", "contratado"];
const ETAPA_LABELS: Record<string, string> = {
  inscrito: "Inscrito",
  analise: "Em Análise",
  entrevista: "Entrevista",
  encaminhado: "Encaminhado",
  contratado: "Contratado",
};
const ETAPA_COLORS: Record<string, string> = {
  inscrito: "bg-muted text-muted-foreground",
  analise: "bg-secondary/20 text-secondary",
  entrevista: "bg-primary/20 text-primary",
  encaminhado: "bg-accent/20 text-accent",
  contratado: "bg-accent text-accent-foreground",
};

const SKILL_OPTIONS = [
  "Excel", "Word", "PowerPoint", "Informática", "Atendimento ao cliente",
  "Vendas", "Logística", "Cozinha", "Limpeza", "Construção civil",
  "Elétrica", "Mecânica", "Soldagem", "Costura", "Marketing digital",
  "Redes sociais", "Design", "Programação", "Inglês", "Espanhol",
];

type TabType = "matches" | "candidaturas" | "oportunidades" | "ead" | "perfil";

export default function CandidatoDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>("matches");
  const [searchArea, setSearchArea] = useState("");
  const [vagaDetalhe, setVagaDetalhe] = useState<any>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [showCurriculo, setShowCurriculo] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile edit state
  const [editForm, setEditForm] = useState<any>({});

  const { data: perfil, refetch: refetchPerfil } = useQuery({
    queryKey: ["candidato-perfil", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidatos")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: areasDB } = useQuery({
    queryKey: ["areas-atuacao"],
    queryFn: async () => {
      const { data, error } = await supabase.from("areas_atuacao").select("id, nome, setor").order("nome");
      if (error) throw error;
      return data;
    },
  });

  const { data: candidatoAreas, refetch: refetchAreas } = useQuery({
    queryKey: ["candidato-areas", perfil?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidato_areas")
        .select("area_id")
        .eq("candidato_id", perfil!.id);
      if (error) throw error;
      return data?.map((r) => r.area_id) ?? [];
    },
    enabled: !!perfil,
  });

  const [editAreas, setEditAreas] = useState<string[]>([]);

  // Sync editAreas when candidatoAreas loads or editing starts
  useEffect(() => {
    if (candidatoAreas) setEditAreas(candidatoAreas);
  }, [candidatoAreas]);

  const { data: candidaturas } = useQuery({
    queryKey: ["minhas-candidaturas", perfil?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidaturas")
        .select("*, vagas(titulo, descricao, area, modalidade, nivel, salario_faixa, empresas(nome))")
        .eq("candidato_id", perfil!.id)
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!perfil,
  });

  const { data: vagasAbertas } = useQuery({
    queryKey: ["vagas-disponiveis", searchArea],
    queryFn: async () => {
      let query = supabase
        .from("vw_vagas_publicas" as any)
        .select("*, empresas(nome)")
        .eq("status", "aberta")
        .order("criado_em", { ascending: false });
      if (searchArea) query = query.ilike("area", `%${searchArea}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: notificacoes } = useQuery({
    queryKey: ["notificacoes", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notificacoes")
        .select("*")
        .eq("user_id", user!.id)
        .order("criado_em", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Realtime subscription for notifications and candidatura updates
  useEffect(() => {
    if (!user) return;

    const notifChannel = supabase
      .channel("notificacoes-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notificacoes", filter: `user_id=eq.${user.id}` },
        (payload) => {
          toast.info("Nova notificação", { description: (payload.new as any).conteudo });
          setUnreadCount((c) => c + 1);
          queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
        }
      )
      .subscribe();

    const candChannel = supabase
      .channel("candidaturas-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "candidaturas" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["minhas-candidaturas"] });
          toast.info("Sua candidatura foi atualizada!");
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notifChannel);
      supabase.removeChannel(candChannel);
    };
  }, [user, queryClient]);

  useEffect(() => {
    if (notificacoes) {
      setUnreadCount(notificacoes.filter((n) => !n.lida).length);
    }
  }, [notificacoes]);

  const candidatarMutation = useMutation({
    mutationFn: async (vagaId: string) => {
      const { error } = await supabase.from("candidaturas").insert({
        candidato_id: perfil!.id,
        vaga_id: vagaId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Candidatura enviada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["minhas-candidaturas"] });
    },
    onError: (err: any) => toast.error("Erro ao candidatar", { description: err.message }),
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (updates: any) => {
      const { error } = await supabase
        .from("candidatos")
        .update(updates)
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Perfil atualizado!");
      setEditingProfile(false);
      refetchPerfil();
    },
    onError: (err: any) => toast.error("Erro", { description: err.message }),
  });

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const fileExt = file.name.split(".").pop();
    const filePath = `${user.id}/avatar.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast.error("Erro ao enviar foto", { description: uploadError.message });
      return;
    }

    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filePath);

    await supabase
      .from("candidatos")
      .update({ avatar_url: urlData.publicUrl })
      .eq("user_id", user.id);

    toast.success("Foto atualizada!");
    refetchPerfil();
  };

  const toggleSkill = (skill: string) => {
    const current = editForm.skills || perfil?.skills || [];
    const updated = current.includes(skill)
      ? current.filter((s: string) => s !== skill)
      : [...current, skill];
    setEditForm({ ...editForm, skills: updated });
  };

  const candidaturasIds = new Set(candidaturas?.map((c) => c.vaga_id) ?? []);

  // Stats
  const ativas = candidaturas?.filter((c) => c.etapa !== "contratado" && c.etapa !== "reprovado").length ?? 0;
  const etapaAtual = candidaturas?.[0]?.etapa ?? "—";
  const scoreGeral = perfil?.score_geral ?? 0;

  const initials = (perfil?.como_chamar || perfil?.nome_completo || "?")
    .split(" ")
    .map((n: string) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <Header />

      <main className="flex-1">
        {/* Top hero */}
        <div className="bg-primary px-4 pb-8 pt-6 text-primary-foreground">
          <div className="container flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-16 w-16 border-2 border-primary-foreground/30">
                <AvatarImage src={perfil?.avatar_url ?? undefined} />
                <AvatarFallback className="bg-secondary text-secondary-foreground text-xl font-bold">{initials}</AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold">
                Olá, {perfil?.como_chamar || perfil?.nome_completo || "Candidato"} 👋
              </h1>
              <p className="text-sm opacity-80">Bem-vindo ao seu painel</p>
            </div>
            <button className="relative rounded-lg p-2 hover:bg-primary-foreground/10" onClick={() => setUnreadCount(0)}>
              <Bell className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="container -mt-4 grid grid-cols-2 gap-3 px-4 sm:grid-cols-4">
          {[
            { icon: FileText, label: "Candidaturas ativas", value: ativas, color: "text-secondary" },
            { icon: TrendingUp, label: "Etapa atual", value: ETAPA_LABELS[etapaAtual] ?? etapaAtual, color: "text-primary" },
            { icon: BookOpen, label: "Cursos", value: perfil?.interesse_curso ? "Sim" : "—", color: "text-accent" },
            { icon: Star, label: "Score do perfil", value: scoreGeral, color: "text-secondary" },
          ].map((s) => (
            <Card key={s.label} className="shadow-sm">
              <CardContent className="flex flex-col items-center p-4 text-center">
                <s.icon className={`mb-1 h-6 w-6 ${s.color}`} />
                <p className="text-lg font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground leading-tight">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA Avaliação Comportamental */}
        <div className="container mt-4 px-4">
          <Card className="border-primary/20 bg-primary/5 cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate("/candidato/avaliacao-comportamental")}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Star className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">Avaliação de Perfil Profissional</p>
                <p className="text-xs text-muted-foreground">Descubra seu perfil DISC e conecte-se às vagas ideais</p>
              </div>
              <TrendingUp className="h-5 w-5 text-primary" />
            </CardContent>
          </Card>
        </div>

        {/* CTA Importar Currículo */}
        <div className="container mt-3 px-4">
          <details className="group">
            <summary className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 hover:bg-muted/50 transition-colors list-none">
              <FileUp className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium flex-1">Importar currículo em PDF</span>
              <span className="text-xs text-muted-foreground group-open:hidden">Preencha seu perfil automaticamente</span>
            </summary>
            <div className="mt-3">
              <ImportarCurriculo forUserId={user?.id} onComplete={() => refetchPerfil()} />
            </div>
          </details>
        </div>

        {/* Desktop tabs */}
        <div className="container mt-6 px-4">
          <div className="mb-4 hidden gap-1 rounded-lg bg-muted p-1 md:flex">
            {[
              { key: "matches" as TabType, label: "Matches IA", icon: Sparkles },
              { key: "candidaturas" as TabType, label: "Minhas candidaturas", icon: FileText },
              { key: "oportunidades" as TabType, label: "Oportunidades", icon: Briefcase },
              { key: "ead" as TabType, label: "Cursos EAD", icon: GraduationCap },
              { key: "perfil" as TabType, label: "Meu perfil", icon: User },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>

          {/* Tab: Matches IA */}
          {activeTab === "matches" && (
            <div className="space-y-4 animate-fade-in">
              <CoachCard candidatoId={perfil?.id} />
              <EmpregabilidadeCard
                perfil={perfil}
                candidatoAreas={candidatoAreas ?? []}
                onEditPerfil={() => { setActiveTab("perfil"); setEditingProfile(true); }}
              />
              <MatchesIA
                perfil={perfil}
                candidatoAreas={candidatoAreas ?? []}
                candidaturasIds={candidaturasIds}
                onCandidatar={(vagaId) => candidatarMutation.mutate(vagaId)}
                onVerDetalhes={(vaga) => setVagaDetalhe(vaga)}
              />
            </div>
          )}

          {/* Tab: Candidaturas */}
          {activeTab === "candidaturas" && (
            <div className="space-y-3 animate-fade-in">
              {candidaturas?.length ? (
                candidaturas.map((c) => {
                  const etapaIdx = ETAPAS.indexOf(c.etapa ?? "inscrito");
                  return (
                    <Card key={c.id} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <p className="font-semibold">{(c.vagas as any)?.titulo}</p>
                            <p className="text-sm text-muted-foreground">{(c.vagas as any)?.empresas?.nome}</p>
                          </div>
                          <Badge className={ETAPA_COLORS[c.etapa ?? "inscrito"]}>
                            {ETAPA_LABELS[c.etapa ?? "inscrito"]}
                          </Badge>
                        </div>
                        {/* Progress pipeline */}
                        <div className="mt-3 flex gap-1">
                          {ETAPAS.map((etapa, i) => (
                            <div
                              key={etapa}
                              className={`h-1.5 flex-1 rounded-full transition-colors ${
                                i <= etapaIdx ? "bg-accent" : "bg-muted"
                              }`}
                            />
                          ))}
                        </div>
                        <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                          {ETAPAS.map((e) => (
                            <span key={e}>{ETAPA_LABELS[e]}</span>
                          ))}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-2 w-full text-secondary"
                          onClick={() => setVagaDetalhe(c.vagas)}
                        >
                          Ver detalhes
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <FileText className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
                    <p className="font-medium text-muted-foreground">Nenhuma candidatura ainda</p>
                    <p className="text-sm text-muted-foreground">Veja as oportunidades disponíveis!</p>
                    <Button className="mt-4 bg-secondary text-secondary-foreground hover:bg-secondary/90" onClick={() => setActiveTab("oportunidades")}>
                      Ver vagas
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Tab: Oportunidades */}
          {activeTab === "oportunidades" && (
            <div className="animate-fade-in">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por área..."
                  className="pl-10"
                  value={searchArea}
                  onChange={(e) => setSearchArea(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vagasAbertas?.map((vaga) => (
                  <Card key={vaga.id} className="transition-shadow hover:shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{vaga.titulo}</CardTitle>
                      <p className="text-sm text-muted-foreground">{(vaga.empresas as any)?.nome}</p>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {vaga.area && (
                          <Badge variant="outline" className="text-xs">
                            <Briefcase className="mr-1 h-3 w-3" />{vaga.area}
                          </Badge>
                        )}
                        {vaga.modalidade && (
                          <Badge variant="outline" className="text-xs">
                            <MapPin className="mr-1 h-3 w-3" />{vaga.modalidade}
                          </Badge>
                        )}
                        {vaga.nivel && (
                          <Badge variant="outline" className="text-xs">{vaga.nivel}</Badge>
                        )}
                        <CBOBadge codigo={(vaga as any).cbo_codigo} titulo={(vaga as any).cbo_titulo} />
                      </div>
                      {vaga.salario_faixa && (
                        <p className="mb-2 text-sm font-medium">{vaga.salario_faixa}</p>
                      )}
                      {vaga.descricao && (
                        <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{vaga.descricao}</p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setVagaDetalhe(vaga)}
                        >
                          Detalhes
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                          disabled={!perfil || candidaturasIds.has(vaga.id)}
                          onClick={() => candidatarMutation.mutate(vaga.id)}
                        >
                          {candidaturasIds.has(vaga.id) ? "Candidatado" : "Candidatar-se"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {!vagasAbertas?.length && (
                  <div className="col-span-full rounded-lg border bg-muted/50 p-12 text-center">
                    <Briefcase className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
                    <p className="font-medium text-muted-foreground">Nenhuma vaga encontrada</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "ead" && perfil && (
            <div className="animate-fade-in">
              <EADHub perfil={perfil} candidatoAreas={candidatoAreas ?? []} />
            </div>
          )}
          {/* Tab: Perfil */}
          {activeTab === "perfil" && perfil && (
            <div className="animate-fade-in">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Meus dados</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCurriculo(true)}
                      className="gap-1.5"
                    >
                      <Printer className="h-4 w-4" /> Imprimir CV
                    </Button>
                    <Button
                      variant={editingProfile ? "destructive" : "outline"}
                      size="sm"
                      onClick={() => {
                        if (editingProfile) {
                          setEditingProfile(false);
                        } else {
                          setEditForm({ ...perfil });
                          setEditingProfile(true);
                        }
                      }}
                    >
                      {editingProfile ? "Cancelar" : "Editar"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {!editingProfile ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        ["Nome completo", perfil.nome_completo],
                        ["Como prefere ser chamado", perfil.como_chamar],
                        ["Email", perfil.email],
                        ["Telefone", perfil.telefone],
                        ["Endereço", perfil.endereco],
                        ["Escolaridade", perfil.escolaridade],
                        ["Situação atual", perfil.situacao_atual],
                        ["CNH", perfil.cnh],
                        ["PCD", perfil.is_pcd ? "Sim" : "Não"],
                        ["Idioma", perfil.idioma],
                        ["Canal preferido", perfil.canal_preferido],
                        ["Horário preferido", perfil.horario_preferido],
                      ].map(([label, val]) => (
                        <div key={label as string}>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                          <p className="mt-0.5 font-medium">{(val as string) || "—"}</p>
                        </div>
                      ))}
                      <div className="col-span-full">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Áreas desejadas</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {candidatoAreas?.length ? (
                            candidatoAreas.map((areaId) => {
                              const area = areasDB?.find((a) => a.id === areaId);
                              return area ? <Badge key={areaId} variant="outline">{area.nome}</Badge> : null;
                            })
                          ) : (
                            <span className="text-muted-foreground text-sm">{perfil.area_atuacao_desejada || "Nenhuma área selecionada"}</span>
                          )}
                        </div>
                      </div>
                      <div className="col-span-full">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Skills</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {perfil.skills?.length ? (
                            perfil.skills.map((s: string) => (
                              <Badge key={s} variant="secondary">{s}</Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground text-sm">Nenhuma skill adicionada</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Nome completo</Label>
                          <Input
                            value={editForm.nome_completo ?? ""}
                            onChange={(e) => setEditForm({ ...editForm, nome_completo: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Como prefere ser chamado</Label>
                          <Input
                            value={editForm.como_chamar ?? ""}
                            onChange={(e) => setEditForm({ ...editForm, como_chamar: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Telefone</Label>
                          <Input
                            value={editForm.telefone ?? ""}
                            onChange={(e) => setEditForm({ ...editForm, telefone: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Endereço</Label>
                          <Input
                            value={editForm.endereco ?? ""}
                            onChange={(e) => setEditForm({ ...editForm, endereco: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Idioma</Label>
                          <Input
                            value={editForm.idioma ?? ""}
                            onChange={(e) => setEditForm({ ...editForm, idioma: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Áreas de atuação chips */}
                      <div>
                        <Label className="mb-2 block">Áreas de atuação desejadas</Label>
                        <div className="flex flex-wrap gap-1.5">
                          {areasDB?.map((area) => {
                            const selected = editAreas.includes(area.id);
                            return (
                              <button
                                key={area.id}
                                type="button"
                                onClick={() => selected
                                  ? setEditAreas(editAreas.filter((id) => id !== area.id))
                                  : setEditAreas([...editAreas, area.id])
                                }
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                  selected
                                    ? "border-secondary bg-secondary/10 text-secondary"
                                    : "border-border bg-card text-muted-foreground hover:border-secondary/50"
                                }`}
                              >
                                {area.nome}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Skills chips */}
                      <div>
                        <Label className="mb-2 block">Skills</Label>
                        <div className="flex flex-wrap gap-2">
                          {SKILL_OPTIONS.map((skill) => {
                            const selected = (editForm.skills || []).includes(skill);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => toggleSkill(skill)}
                                className={`rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
                                  selected
                                    ? "border-secondary bg-secondary/10 text-secondary"
                                    : "border-border bg-card text-muted-foreground hover:border-secondary/50"
                                }`}
                              >
                                {skill}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <Button
                        className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
                        disabled={updateProfileMutation.isPending}
                        onClick={async () => {
                          const { id, user_id, criado_em, score_geral, status, ...updates } = editForm;
                          // Update area_atuacao_desejada text field too
                          updates.area_atuacao_desejada = areasDB
                            ?.filter((a) => editAreas.includes(a.id))
                            .map((a) => a.nome)
                            .join(", ") || null;
                          updateProfileMutation.mutate(updates);
                          // Save candidato_areas
                          if (perfil) {
                            await supabase.from("candidato_areas").delete().eq("candidato_id", perfil.id);
                            if (editAreas.length > 0) {
                              await supabase.from("candidato_areas").insert(
                                editAreas.map((areaId) => ({ candidato_id: perfil.id, area_id: areaId }))
                              );
                            }
                            refetchAreas();
                          }
                        }}
                      >
                        {updateProfileMutation.isPending ? "Salvando..." : "Salvar alterações"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* Vaga detail modal */}
      <Dialog open={!!vagaDetalhe} onOpenChange={(o) => !o && setVagaDetalhe(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{vagaDetalhe?.titulo}</DialogTitle>
          </DialogHeader>
          {vagaDetalhe && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{(vagaDetalhe.empresas as any)?.nome}</p>
              <div className="flex flex-wrap gap-2">
                {vagaDetalhe.area && <Badge variant="outline">{vagaDetalhe.area}</Badge>}
                {vagaDetalhe.modalidade && <Badge variant="outline">{vagaDetalhe.modalidade}</Badge>}
                {vagaDetalhe.nivel && <Badge variant="outline">{vagaDetalhe.nivel}</Badge>}
                <CBOBadge codigo={(vagaDetalhe as any).cbo_codigo} titulo={(vagaDetalhe as any).cbo_titulo} showTitulo />
              </div>
              {vagaDetalhe.salario_faixa && (
                <p className="font-medium">{vagaDetalhe.salario_faixa}</p>
              )}
              {vagaDetalhe.descricao && (
                <p className="text-sm text-muted-foreground whitespace-pre-line">{vagaDetalhe.descricao}</p>
              )}
              {!candidaturasIds.has(vagaDetalhe.id) && (
                <Button
                  className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  disabled={!perfil}
                  onClick={() => {
                    candidatarMutation.mutate(vagaDetalhe.id);
                    setVagaDetalhe(null);
                  }}
                >
                  Candidatar-se
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card/95 backdrop-blur safe-area-bottom md:hidden">
        <div className="flex">
          {[
            { key: "matches" as TabType, label: "Matches", icon: Sparkles },
            { key: "candidaturas" as TabType, label: "Candidaturas", icon: FileText },
            { key: "oportunidades" as TabType, label: "Vagas", icon: Briefcase },
            { key: "ead" as TabType, label: "EAD", icon: GraduationCap },
            { key: "perfil" as TabType, label: "Perfil", icon: User },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors ${
                activeTab === t.key ? "text-secondary" : "text-muted-foreground"
              }`}
            >
              <t.icon className="h-5 w-5" />
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="hidden md:block">
        <Footer />
      </div>

      <CurriculoImprimivel
        open={showCurriculo}
        onClose={() => setShowCurriculo(false)}
        perfil={perfil}
        areas={areasDB?.filter((a) => candidatoAreas?.includes(a.id))}
      />
    </div>
  );
}
