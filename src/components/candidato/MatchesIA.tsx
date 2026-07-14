import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Briefcase, MapPin, Calendar, TrendingUp, Target } from "lucide-react";
import { CBOBadge } from "@/components/CBOCombobox";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Props {
  perfil: any;
  candidatoAreas: string[];
  candidaturasIds: Set<string>;
  onCandidatar: (vagaId: string) => void;
  onVerDetalhes: (vaga: any) => void;
}

const ESCOLARIDADE_NIVEL: Record<string, number> = {
  "Fundamental": 1, "Médio incompleto": 2, "Médio": 3, "Médio completo": 3,
  "Técnico": 4, "Superior incompleto": 5, "Superior": 6, "Superior completo": 6,
  "Pós-graduação": 7, "Mestrado": 8, "Doutorado": 9,
};

function calcMatch(perfil: any, areas: string[], vaga: any): { score: number; pontos: string[] } {
  const pontos: string[] = [];
  let tecnico = 0;

  // Área (40 pts)
  const vagaArea = (vaga.area || "").toLowerCase();
  const desejada = (perfil?.area_atuacao_desejada || "").toLowerCase();
  if (vagaArea && (desejada.includes(vagaArea) || vagaArea.includes(desejada))) {
    tecnico += 40;
    pontos.push("Área alinhada com seu interesse");
  } else if (areas.length > 0 && vaga.area_id && areas.includes(vaga.area_id)) {
    tecnico += 40;
    pontos.push("Área de atuação cadastrada");
  } else if (vagaArea && desejada) {
    tecnico += 15;
  } else {
    tecnico += 20;
  }

  // Skills (40 pts)
  const candSkills = (perfil?.skills || []).map((s: string) => s.toLowerCase());
  const vagaDesc = `${vaga.titulo || ""} ${vaga.descricao || ""}`.toLowerCase();
  const matchedSkills = candSkills.filter((s: string) => vagaDesc.includes(s));
  if (candSkills.length > 0) {
    const ratio = Math.min(1, matchedSkills.length / Math.max(3, candSkills.length / 2));
    tecnico += Math.round(ratio * 40);
    if (matchedSkills.length > 0) {
      pontos.push(`${matchedSkills.length} skill${matchedSkills.length > 1 ? "s" : ""} compatível${matchedSkills.length > 1 ? "is" : ""}`);
    }
  } else {
    tecnico += 10;
  }

  // Escolaridade (20 pts)
  const candEsc = ESCOLARIDADE_NIVEL[perfil?.escolaridade || ""] || 0;
  const vagaNivel = (vaga.nivel || "").toLowerCase();
  if (!vagaNivel || candEsc >= 3) {
    tecnico += 20;
  } else {
    tecnico += 10;
  }

  // Behavioral baseline 50% (sem acesso aos pesos da vaga)
  const comportamental = perfil?.tem_perfil_comportamental ? 70 : 50;

  const score = Math.round(tecnico * 0.6 + comportamental * 0.4);
  return { score: Math.min(100, score), pontos };
}

function scoreColor(s: number) {
  if (s >= 80) return "bg-accent text-accent-foreground";
  if (s >= 60) return "bg-secondary text-secondary-foreground";
  if (s >= 40) return "bg-primary/20 text-primary";
  return "bg-muted text-muted-foreground";
}

export function MatchesIA({ perfil, candidatoAreas, candidaturasIds, onCandidatar, onVerDetalhes }: Props) {
  const navigate = useNavigate();

  const { data: vagas } = useQuery({
    queryKey: ["matches-vagas-abertas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_vagas_publicas" as any)
        .select("*, empresas(nome)")
        .eq("status", "aberta")
        .order("criado_em", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: temPerfil } = useQuery({
    queryKey: ["candidato-tem-perfil-comp", perfil?.id],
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

  const { data: entrevistas } = useQuery({
    queryKey: ["proximas-entrevistas", perfil?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entrevistas")
        .select("*, candidaturas!inner(candidato_id, vagas(titulo, empresas(nome)))")
        .eq("candidaturas.candidato_id", perfil!.id)
        .gte("data_hora", new Date().toISOString())
        .order("data_hora", { ascending: true })
        .limit(5);
      if (error) throw error;
      return data;
    },
    enabled: !!perfil?.id,
  });

  const ranked = useMemo(() => {
    if (!vagas || !perfil) return [];
    const enriched = { ...perfil, tem_perfil_comportamental: !!temPerfil };
    return vagas
      .filter((v) => !candidaturasIds.has(v.id))
      .map((v) => ({ vaga: v, ...calcMatch(enriched, candidatoAreas, v) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [vagas, perfil, candidatoAreas, candidaturasIds, temPerfil]);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Próximas entrevistas */}
      {entrevistas && entrevistas.length > 0 && (
        <Card className="border-accent/30 bg-accent/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5 text-accent" />
              Próximas entrevistas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {entrevistas.map((e: any) => (
              <div key={e.id} className="flex items-center justify-between rounded-md bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{e.candidaturas?.vagas?.titulo}</p>
                  <p className="text-xs text-muted-foreground">{e.candidaturas?.vagas?.empresas?.nome}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{format(new Date(e.data_hora), "dd/MM HH:mm", { locale: ptBR })}</p>
                  {e.local && <p className="text-xs text-muted-foreground">{e.local}</p>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* CTA perfil comportamental */}
      {!temPerfil && (
        <Card className="border-primary/30 bg-primary/5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate("/candidato/avaliacao-comportamental")}>
          <CardContent className="flex items-center gap-3 p-4">
            <Target className="h-6 w-6 text-primary" />
            <div className="flex-1">
              <p className="text-sm font-semibold">Aumente sua compatibilidade</p>
              <p className="text-xs text-muted-foreground">Conclua a Avaliação de Perfil para melhorar seu match</p>
            </div>
            <TrendingUp className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 px-1">
        <Sparkles className="h-5 w-5 text-secondary" />
        <h2 className="font-bold">Vagas recomendadas para você</h2>
      </div>

      {/* Ranked list */}
      {ranked.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Briefcase className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-muted-foreground">Nenhuma vaga compatível disponível no momento.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {ranked.map(({ vaga, score, pontos }) => (
            <Card key={vaga.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-4">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="font-semibold leading-tight">{vaga.titulo}</p>
                    <p className="text-xs text-muted-foreground">{(vaga.empresas as any)?.nome}</p>
                  </div>
                  <Badge className={`${scoreColor(score)} shrink-0 font-bold`}>
                    {score}%
                  </Badge>
                </div>
                <div className="mb-2 flex flex-wrap gap-1">
                  {vaga.area && <Badge variant="outline" className="text-[10px]"><Briefcase className="mr-0.5 h-2.5 w-2.5" />{vaga.area}</Badge>}
                  {vaga.modalidade && <Badge variant="outline" className="text-[10px]"><MapPin className="mr-0.5 h-2.5 w-2.5" />{vaga.modalidade}</Badge>}
                  <CBOBadge codigo={vaga.cbo_codigo} titulo={vaga.cbo_titulo} />
                </div>
                {pontos.length > 0 && (
                  <ul className="mb-3 space-y-0.5 text-xs text-muted-foreground">
                    {pontos.slice(0, 2).map((p, i) => (
                      <li key={i} className="flex items-start gap-1">
                        <span className="text-accent">✓</span> {p}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => onVerDetalhes(vaga)}>
                    Detalhes
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                    onClick={() => onCandidatar(vaga.id)}
                  >
                    Candidatar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}