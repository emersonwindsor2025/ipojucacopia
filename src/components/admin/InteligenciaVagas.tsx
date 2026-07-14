import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Brain, Target, TrendingUp } from "lucide-react";

export function InteligenciaVagas() {
  const { data: vagas } = useQuery({
    queryKey: ["admin-intel-vagas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vagas")
        .select("id, titulo, status, perfil_alvo_inferido, competencias, classificacao_estrategica, cbo_titulo")
        .eq("status", "aberta")
        .limit(500);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: candCount } = useQuery({
    queryKey: ["admin-intel-cand-count"],
    queryFn: async () => {
      const { count } = await supabase.from("candidaturas").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const total = vagas?.length ?? 0;
  const discCount: Record<string, number> = {};
  const setoresCount: Record<string, number> = {};
  const compCount: Record<string, number> = {};
  for (const v of vagas || []) {
    const p: any = v.perfil_alvo_inferido;
    if (p?.disc_dominante) discCount[p.disc_dominante] = (discCount[p.disc_dominante] || 0) + 1;
    if (p?.disc_secundario) discCount[p.disc_secundario] = (discCount[p.disc_secundario] || 0) + 0.5;
    const c: any = v.classificacao_estrategica;
    if (c?.setor_estrategico) setoresCount[c.setor_estrategico] = (setoresCount[c.setor_estrategico] || 0) + 1;
    for (const comp of ((v.competencias as any[]) || [])) {
      if (comp?.nome) compCount[comp.nome] = (compCount[comp.nome] || 0) + 1;
    }
  }
  const discRanking = Object.entries(discCount).sort((a, b) => b[1] - a[1]);
  const setorRanking = Object.entries(setoresCount).sort((a, b) => b[1] - a[1]);
  const gaps = Object.entries(compCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const maxDisc = Math.max(1, ...discRanking.map(([, n]) => n));
  const maxGap = Math.max(1, ...gaps.map(([, n]) => n));

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground italic">IA informa, Secretaria decide.</p>

      <div className="grid gap-3 sm:grid-cols-4">
        <Card><CardContent className="flex items-center gap-3 p-4">
          <Briefcase className="h-8 w-8 text-primary" />
          <div><p className="text-2xl font-bold">{total}</p><p className="text-xs text-muted-foreground">Vagas ativas</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4">
          <TrendingUp className="h-8 w-8 text-secondary" />
          <div><p className="text-2xl font-bold">{candCount ?? 0}</p><p className="text-xs text-muted-foreground">Candidaturas no funil</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4">
          <Brain className="h-8 w-8 text-accent" />
          <div><p className="text-2xl font-bold">{discRanking[0]?.[0] || "—"}</p><p className="text-xs text-muted-foreground">DISC mais demandado</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4">
          <Target className="h-8 w-8 text-primary" />
          <div><p className="text-2xl font-bold capitalize">{(setorRanking[0]?.[0] || "—").replace(/_/g, " ")}</p><p className="text-xs text-muted-foreground">Setor foco</p></div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Perfis comportamentais mais demandados</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {!discRanking.length && <p className="text-sm text-muted-foreground">Sem dados — gere dossiês de vagas.</p>}
          {discRanking.map(([disc, n]) => (
            <div key={disc}>
              <div className="flex justify-between text-xs mb-1"><span>{disc}</span><strong>{n}</strong></div>
              <div className="h-2 bg-muted rounded overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${(n / maxDisc) * 100}%` }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Gaps de competência do município</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {!gaps.length && <p className="text-sm text-muted-foreground">Sem competências mapeadas ainda.</p>}
          {gaps.map(([nome, n]) => (
            <div key={nome} className="flex items-center justify-between border-b last:border-0 py-1.5">
              <div className="flex-1">
                <div className="text-sm font-medium">{nome}</div>
                <div className="h-1.5 bg-muted rounded overflow-hidden mt-1">
                  <div className="h-full bg-secondary" style={{ width: `${(n / maxGap) * 100}%` }} />
                </div>
              </div>
              <Badge variant="outline" className="ml-3">{n} vagas</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Vagas abertas (ranking por dossiê)</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 max-h-96 overflow-y-auto">
          {vagas?.map((v) => (
            <div key={v.id} className="flex items-center justify-between text-sm border-b last:border-0 py-1.5">
              <div>
                <strong>{v.titulo}</strong>
                <span className="text-xs text-muted-foreground ml-2">{v.cbo_titulo || "—"}</span>
              </div>
              <Badge variant={v.perfil_alvo_inferido ? "default" : "secondary"}>
                {v.perfil_alvo_inferido ? "com dossiê" : "sem dossiê"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}