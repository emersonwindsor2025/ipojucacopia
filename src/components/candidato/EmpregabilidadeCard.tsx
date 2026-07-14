import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, TrendingUp, Sparkles, ArrowRight } from "lucide-react";

interface Props {
  perfil: any;
  candidatoAreas: string[];
  onEditPerfil: () => void;
}

interface Missao {
  id: string;
  label: string;
  pontos: number;
  ok: boolean;
  cta?: { label: string; onClick: () => void };
}

export function EmpregabilidadeCard({ perfil, candidatoAreas, onEditPerfil }: Props) {
  const navigate = useNavigate();

  const { data: cursos } = useQuery({
    queryKey: ["candidato-cursos-count", perfil?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("candidato_cursos")
        .select("*", { count: "exact", head: true })
        .eq("candidato_id", perfil!.id);
      return count ?? 0;
    },
    enabled: !!perfil?.id,
  });

  const { data: perfilComportamental } = useQuery({
    queryKey: ["meu-perfil-comportamental", perfil?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("perfis_comportamentais")
        .select("id, perfil_primario")
        .eq("candidato_id", perfil!.id)
        .maybeSingle();
      return data;
    },
    enabled: !!perfil?.id,
  });

  if (!perfil) return null;

  const dadosBasicosOk = !!(
    perfil.nome_completo &&
    perfil.telefone &&
    perfil.endereco &&
    perfil.data_nascimento &&
    perfil.escolaridade
  );
  const skillsOk = Array.isArray(perfil.skills) && perfil.skills.length >= 3;
  const areasOk = candidatoAreas.length > 0;
  const cursosOk = (cursos ?? 0) > 0;
  const avaliacaoOk = !!perfilComportamental;
  const avatarOk = !!perfil.avatar_url;
  const videoOk = !!perfil.video_url;

  const missoes: Missao[] = [
    {
      id: "dados",
      label: "Completar dados pessoais (telefone, endereço, escolaridade)",
      pontos: 20,
      ok: dadosBasicosOk,
      cta: { label: "Editar perfil", onClick: onEditPerfil },
    },
    {
      id: "areas",
      label: "Cadastrar pelo menos 1 área de interesse",
      pontos: 15,
      ok: areasOk,
      cta: { label: "Adicionar áreas", onClick: onEditPerfil },
    },
    {
      id: "skills",
      label: "Marcar 3 ou mais competências",
      pontos: 15,
      ok: skillsOk,
      cta: { label: "Adicionar skills", onClick: onEditPerfil },
    },
    {
      id: "cursos",
      label: "Cadastrar cursos desejados ou em andamento",
      pontos: 10,
      ok: cursosOk,
      cta: { label: "Adicionar cursos", onClick: onEditPerfil },
    },
    {
      id: "avaliacao",
      label: "Fazer a avaliação comportamental (DISC + Big Five)",
      pontos: 25,
      ok: avaliacaoOk,
      cta: {
        label: "Fazer avaliação",
        onClick: () => navigate("/candidato/avaliacao-comportamental"),
      },
    },
    {
      id: "avatar",
      label: "Adicionar foto de perfil",
      pontos: 5,
      ok: avatarOk,
      cta: { label: "Enviar foto", onClick: onEditPerfil },
    },
    {
      id: "video",
      label: "Gravar vídeo de apresentação (1 min)",
      pontos: 10,
      ok: videoOk,
      cta: { label: "Em breve", onClick: () => {} },
    },
  ];

  const score = missoes.reduce((sum, m) => sum + (m.ok ? m.pontos : 0), 0);
  const completas = missoes.filter((m) => m.ok).length;
  const proximaMissao = missoes.find((m) => !m.ok);

  const nivel =
    score >= 90
      ? { label: "Pronto para o mercado", color: "bg-accent text-accent-foreground" }
      : score >= 65
      ? { label: "Quase lá", color: "bg-primary text-primary-foreground" }
      : score >= 35
      ? { label: "Em construção", color: "bg-secondary text-secondary-foreground" }
      : { label: "Comece por aqui", color: "bg-muted text-muted-foreground" };

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-card to-accent/5">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Sua empregabilidade</h3>
              <p className="text-xs text-muted-foreground">
                {completas} de {missoes.length} missões concluídas
              </p>
            </div>
          </div>
          <Badge className={nivel.color}>{nivel.label}</Badge>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-3xl font-bold text-primary">{score}</span>
            <span className="text-xs text-muted-foreground">de 100 pontos</span>
          </div>
          <Progress value={score} className="h-2" />
        </div>

        {proximaMissao && (
          <div className="rounded-lg border border-dashed border-primary/30 bg-card p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Próxima missão · +{proximaMissao.pontos} pts
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium leading-tight">{proximaMissao.label}</p>
              {proximaMissao.cta && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={proximaMissao.cta.onClick}
                  className="shrink-0"
                >
                  {proximaMissao.cta.label}
                  <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        )}

        <details className="group">
          <summary className="cursor-pointer text-xs font-medium text-primary hover:underline list-none flex items-center gap-1">
            Ver todas as missões
            <ArrowRight className="h-3 w-3 transition-transform group-open:rotate-90" />
          </summary>
          <ul className="mt-3 space-y-2">
            {missoes.map((m) => (
              <li
                key={m.id}
                className={`flex items-start gap-2 text-sm rounded-md p-2 ${
                  m.ok ? "opacity-60" : "bg-muted/30"
                }`}
              >
                {m.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
                )}
                <span className={`flex-1 leading-tight ${m.ok ? "line-through" : ""}`}>
                  {m.label}
                </span>
                <Badge variant="outline" className="text-xs shrink-0">
                  +{m.pontos}
                </Badge>
              </li>
            ))}
          </ul>
        </details>
      </CardContent>
    </Card>
  );
}