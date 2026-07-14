import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Briefcase, CalendarCheck, Trophy, AlertTriangle, ArrowRight } from "lucide-react";
import type { SecretariaView } from "@/pages/SecretariaDashboard";

interface Props {
  onNavigate: (v: SecretariaView) => void;
}

export function SecretariaOverview({ onNavigate }: Props) {
  const { data: candidatosCount } = useQuery({
    queryKey: ["sec-candidatos-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("candidatos").select("*", { count: "exact", head: true }).eq("status", "ativo");
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: vagas } = useQuery({
    queryKey: ["sec-vagas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vagas").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: candidaturas } = useQuery({
    queryKey: ["sec-candidaturas-overview"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidaturas")
        .select("*, candidatos(nome_completo)");
      if (error) throw error;
      return data;
    },
  });

  const ativos = candidatosCount ?? 0;
  const vagasAbertas = vagas?.filter((v) => v.status === "aberta").length ?? 0;
  const emEntrevista = candidaturas?.filter((c) => c.etapa === "entrevista").length ?? 0;

  const now = new Date();
  const mesAtual = now.getMonth();
  const anoAtual = now.getFullYear();
  const contratadosMes = candidaturas?.filter((c) => {
    if (c.etapa !== "contratado") return false;
    const d = new Date(c.criado_em ?? "");
    return d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
  }).length ?? 0;

  // Candidatos aguardando triagem há mais de 48h
  const h48 = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const aguardandoTriagem = candidaturas?.filter((c) => {
    if (c.etapa !== "inscrito") return false;
    const criado = new Date(c.criado_em ?? "");
    return criado < h48;
  }) ?? [];

  const stats = [
    { icon: Users, label: "Candidatos ativos", value: ativos, color: "text-primary" },
    { icon: Briefcase, label: "Vagas abertas", value: vagasAbertas, color: "text-secondary" },
    { icon: CalendarCheck, label: "Em entrevista", value: emEntrevista, color: "text-accent" },
    { icon: Trophy, label: "Contratados no mês", value: contratadosMes, color: "text-accent" },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                <s.icon className={`h-6 w-6 ${s.color}`} />
              </div>
              <div>
                <p className="text-3xl font-bold">{s.value}</p>
                <p className="text-sm text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alert */}
      {aguardandoTriagem.length > 0 && (
        <Card className="border-secondary bg-secondary/5">
          <CardContent className="flex items-center gap-3 p-4">
            <AlertTriangle className="h-5 w-5 text-secondary shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-foreground">
                {aguardandoTriagem.length} candidato(s) aguardando triagem há mais de 48h
              </p>
              <p className="text-sm text-muted-foreground">
                Revise o pipeline para agilizar o encaminhamento.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onNavigate("kanban")}>
              Ver pipeline <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onNavigate("kanban")}>
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <p className="font-semibold">Pipeline Kanban</p>
            <p className="text-sm text-muted-foreground">Gerenciar candidatos por etapa</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onNavigate("vagas")}>
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-secondary/10">
              <Briefcase className="h-6 w-6 text-secondary" />
            </div>
            <p className="font-semibold">Gestão de Vagas</p>
            <p className="text-sm text-muted-foreground">Vagas, inscritos e novas vagas</p>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onNavigate("base")}>
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
              <Trophy className="h-6 w-6 text-accent" />
            </div>
            <p className="font-semibold">Painel de Base</p>
            <p className="text-sm text-muted-foreground">Métricas e exportações</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent candidaturas */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Candidaturas recentes</h3>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("kanban")}>
              Ver todas <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2">
            {candidaturas?.slice(0, 5).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="font-medium text-sm">{(c.candidatos as any)?.nome_completo}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(c.criado_em ?? "").toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <Badge variant="outline">{c.etapa}</Badge>
              </div>
            ))}
            {!candidaturas?.length && (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhuma candidatura registrada.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
