import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Cov = {
  total_candidatos: number;
  com_perfil: number;
  convites_total: number;
  convites_enviados: number;
  convites_respondidos: number;
};

export default function TriagemAdmin() {
  const { user, roles, loading } = useAuth();
  const [cov, setCov] = useState<Cov | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    (async () => {
      const [cTotal, cPerfil, cConv, cEnv, cResp] = await Promise.all([
        supabase.from("candidatos").select("id", { count: "exact", head: true }),
        supabase.from("perfis_comportamentais").select("candidato_id", { count: "exact", head: true }),
        supabase.from("convites_perfil").select("id", { count: "exact", head: true }),
        supabase.from("convites_perfil").select("id", { count: "exact", head: true }).eq("status", "enviado"),
        supabase.from("convites_perfil").select("id", { count: "exact", head: true }).eq("status", "respondido"),
      ]);
      setCov({
        total_candidatos: cTotal.count || 0,
        com_perfil: cPerfil.count || 0,
        convites_total: cConv.count || 0,
        convites_enviados: cEnv.count || 0,
        convites_respondidos: cResp.count || 0,
      });
      setCarregando(false);
    })();
  }, []);

  if (loading || carregando) return <div className="p-6 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Carregando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes("admin") && !roles.includes("secretaria")) return <Navigate to="/" replace />;
  if (!cov) return null;

  const pctPerfil = cov.total_candidatos ? Math.round((cov.com_perfil / cov.total_candidatos) * 100) : 0;
  const pctResp = cov.convites_enviados ? Math.round((cov.convites_respondidos / cov.convites_enviados) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Cobertura de Perfil Comportamental</h1>
            <p className="text-sm text-muted-foreground">Monitoramento da camada que enriquece o matching.</p>
          </div>
          <Button asChild variant="outline" size="sm"><Link to="/triagem">← Triagem</Link></Button>
        </header>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Cobertura geral</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>{cov.com_perfil} de {cov.total_candidatos} candidatos com perfil</span>
              <strong>{pctPerfil}%</strong>
            </div>
            <Progress value={pctPerfil} className="h-2" />
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPI label="Candidatos" value={cov.total_candidatos} />
          <KPI label="Com perfil" value={cov.com_perfil} accent="text-emerald-600" />
          <KPI label="Convites enviados" value={cov.convites_enviados} accent="text-primary" />
          <KPI label="Respondidos" value={cov.convites_respondidos} accent="text-emerald-600" />
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Taxa de resposta</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>{cov.convites_respondidos} de {cov.convites_enviados} convites enviados</span>
              <strong>{pctResp}%</strong>
            </div>
            <Progress value={pctResp} className="h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 text-xs text-muted-foreground">
            <strong>Princípio:</strong> perfil ausente nunca penaliza o candidato — aparece como preliminar.
            Cobertura baixa é sinal pra Secretaria intensificar convites, não pra esconder candidatos.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KPI({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`text-2xl font-bold ${accent || ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}