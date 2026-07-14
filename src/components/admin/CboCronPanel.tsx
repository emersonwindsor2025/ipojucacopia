import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tag, CheckCircle2, Clock, XCircle, Loader2, RefreshCw, Activity } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function CboCronPanel() {
  const ativos = useQuery({
    queryKey: ["cbo-cron", "ativos"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidatos")
        .select("*", { count: "exact", head: true })
        .eq("status", "ativo");
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });

  const comCbo = useQuery({
    queryKey: ["cbo-cron", "com-cbo"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidatos")
        .select("*", { count: "exact", head: true })
        .eq("status", "ativo")
        .not("cbo_codigo", "is", null);
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });

  const candComSugestao = useQuery({
    queryKey: ["cbo-cron", "cand-com-sug"],
    queryFn: async () => {
      // contar candidatos distintos com pelo menos 1 sugestão
      const { data, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("candidato_id");
      if (error) throw error;
      const set = new Set((data || []).map((r: any) => r.candidato_id));
      return set.size;
    },
    refetchInterval: 30000,
  });

  const pendentes = useQuery({
    queryKey: ["cbo-cron", "pendentes"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("*", { count: "exact", head: true })
        .eq("status", "pendente");
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });

  const confirmadas = useQuery({
    queryKey: ["cbo-cron", "confirmadas"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("*", { count: "exact", head: true })
        .eq("status", "confirmado");
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });

  const rejeitadas = useQuery({
    queryKey: ["cbo-cron", "rejeitadas"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("*", { count: "exact", head: true })
        .eq("status", "rejeitado");
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });

  const ultimas = useQuery({
    queryKey: ["cbo-cron", "ultimas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("id,candidato_id,cbo_codigo,cbo_titulo,confianca,status,criado_em")
        .order("criado_em", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 15000,
  });

  // Lotes processados: agrupa por minuto pelas últimas ~6h
  const lotes = useQuery({
    queryKey: ["cbo-cron", "lotes"],
    queryFn: async () => {
      const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from("candidato_cbo_sugestoes")
        .select("criado_em, candidato_id")
        .gte("criado_em", since)
        .order("criado_em", { ascending: false });
      if (error) throw error;
      const buckets = new Map<string, Set<string>>();
      for (const r of data || []) {
        const d = new Date((r as any).criado_em);
        d.setSeconds(0, 0);
        const k = d.toISOString();
        if (!buckets.has(k)) buckets.set(k, new Set());
        buckets.get(k)!.add((r as any).candidato_id);
      }
      return Array.from(buckets.entries())
        .map(([k, set]) => ({ minuto: k, candidatos: set.size }))
        .slice(0, 30);
    },
    refetchInterval: 30000,
  });

  const refreshAll = () => {
    ativos.refetch();
    comCbo.refetch();
    candComSugestao.refetch();
    pendentes.refetch();
    confirmadas.refetch();
    rejeitadas.refetch();
    ultimas.refetch();
    lotes.refetch();
  };

  const totalAtivos = ativos.data ?? 0;
  const totalComCbo = comCbo.data ?? 0;
  const totalComSug = candComSugestao.data ?? 0;
  const semCbo = Math.max(0, totalAtivos - totalComCbo);
  const semSugestao = Math.max(0, semCbo - Math.max(0, totalComSug - totalComCbo));
  const pctCobertura = totalAtivos > 0 ? Math.round(((totalComCbo + Math.max(0, totalComSug - totalComCbo)) / totalAtivos) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            Cron de Enriquecimento CBO
          </h2>
          <p className="text-sm text-muted-foreground">
            Executa automaticamente a cada 1 minuto, processando lotes de 25 candidatos.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refreshAll}>
          <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Tag className="h-4 w-4" /> Universo ativo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalAtivos.toLocaleString("pt-BR")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Com CBO oficial</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">{totalComCbo.toLocaleString("pt-BR")}</p>
            <p className="text-xs text-muted-foreground">{totalAtivos > 0 ? ((totalComCbo / totalAtivos) * 100).toFixed(1) : 0}% do total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> Aguardando triagem</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-amber-600">{(pendentes.data ?? 0).toLocaleString("pt-BR")}</p>
            <p className="text-xs text-muted-foreground">sugestões pendentes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><XCircle className="h-4 w-4 text-red-600" /> Sem sugestão ainda</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-red-600">{semSugestao.toLocaleString("pt-BR")}</p>
            <p className="text-xs text-muted-foreground">a processar pelo cron</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Cobertura geral (oficial + sugestões IA)</CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={pctCobertura} />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{pctCobertura}% cobertos</span>
            <span>
              Confirmadas: <strong className="text-foreground">{(confirmadas.data ?? 0).toLocaleString("pt-BR")}</strong> ·
              Rejeitadas: <strong className="text-foreground ml-1">{(rejeitadas.data ?? 0).toLocaleString("pt-BR")}</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Últimos lotes (por minuto)</CardTitle>
          </CardHeader>
          <CardContent>
            {lotes.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (lotes.data || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lote processado nas últimas 6h.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead className="text-right">Candidatos processados</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(lotes.data || []).map((l) => (
                    <TableRow key={l.minuto}>
                      <TableCell>
                        {formatDistanceToNow(new Date(l.minuto), { addSuffix: true, locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-right font-mono">{l.candidatos}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Últimas sugestões geradas</CardTitle>
          </CardHeader>
          <CardContent>
            {ultimas.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>CBO</TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead>Conf.</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(ultimas.data || []).map((s: any) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs">{s.cbo_codigo}</TableCell>
                      <TableCell className="text-xs">{s.cbo_titulo}</TableCell>
                      <TableCell>
                        <Badge variant={s.confianca === "alta" ? "default" : s.confianca === "media" ? "secondary" : "outline"}>
                          {s.confianca}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.status === "confirmado" ? "default" : s.status === "rejeitado" ? "destructive" : "outline"}>
                          {s.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}