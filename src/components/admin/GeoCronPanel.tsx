import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, CheckCircle2, Clock, XCircle, Loader2, RefreshCw, Activity, Play } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

function useCount(key: string, build: (q: any) => any) {
  return useQuery({
    queryKey: ["geo-cron", key],
    queryFn: async () => {
      const q = build(supabase.from("candidatos").select("*", { count: "exact", head: true }).eq("status", "ativo"));
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 30000,
  });
}

export function GeoCronPanel() {
  const [rodando, setRodando] = useState(false);
  const ativos = useCount("ativos", (q) => q);
  const pendentes = useCount("pendentes", (q) => q.eq("geo_status", "pendente"));
  const ok = useCount("ok", (q) => q.eq("geo_status", "ok"));
  const semEndereco = useCount("sem", (q) => q.in("geo_status", ["sem_endereco", "nao_encontrado"]));
  const erros = useCount("erro", (q) => q.eq("geo_status", "erro"));

  const ultimas = useQuery({
    queryKey: ["geo-cron", "ultimas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidatos")
        .select("id,nome_completo,bairro,cidade,latitude,longitude,geo_status,geo_atualizado_em")
        .not("geo_atualizado_em", "is", null)
        .order("geo_atualizado_em", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 15000,
  });

  const lotes = useQuery({
    queryKey: ["geo-cron", "lotes"],
    queryFn: async () => {
      const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from("candidatos")
        .select("geo_atualizado_em, geo_status")
        .gte("geo_atualizado_em", since)
        .order("geo_atualizado_em", { ascending: false })
        .limit(1000);
      if (error) throw error;
      const buckets = new Map<string, { total: number; ok: number }>();
      for (const r of data || []) {
        const d = new Date((r as any).geo_atualizado_em);
        d.setSeconds(0, 0);
        const k = d.toISOString();
        if (!buckets.has(k)) buckets.set(k, { total: 0, ok: 0 });
        const b = buckets.get(k)!;
        b.total++;
        if ((r as any).geo_status === "ok") b.ok++;
      }
      return Array.from(buckets.entries())
        .map(([k, v]) => ({ minuto: k, ...v }))
        .slice(0, 30);
    },
    refetchInterval: 30000,
  });

  const refreshAll = () => {
    ativos.refetch();
    pendentes.refetch();
    ok.refetch();
    semEndereco.refetch();
    erros.refetch();
    ultimas.refetch();
    lotes.refetch();
  };

  const dispararAgora = async () => {
    setRodando(true);
    try {
      const { data, error } = await supabase.functions.invoke("enriquecer-geo", { body: { limite: 20 } });
      if (error) throw error;
      const r: any = data || {};
      toast.success(`Lote processado: ${r.ok ?? 0} OK · ${r.sem ?? 0} sem endereço · ${r.erro ?? 0} erros`);
      refreshAll();
    } catch (e: any) {
      toast.error("Falha ao disparar: " + (e?.message || "erro"));
    } finally {
      setRodando(false);
    }
  };

  const totalAtivos = ativos.data ?? 0;
  const totalOk = ok.data ?? 0;
  const pct = totalAtivos > 0 ? Math.round((totalOk / totalAtivos) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            Cron de Georreferenciamento
          </h2>
          <p className="text-sm text-muted-foreground">
            Executa a cada 1 minuto · lotes de 20 candidatos · provedor Nominatim (OpenStreetMap, 1 req/seg).
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={dispararAgora} disabled={rodando}>
            {rodando ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
            Rodar lote agora
          </Button>
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><MapPin className="h-4 w-4" /> Universo ativo</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{totalAtivos.toLocaleString("pt-BR")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Geocodificados</CardTitle></CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">{totalOk.toLocaleString("pt-BR")}</p>
            <p className="text-xs text-muted-foreground">{pct}% do total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> Pendentes</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-amber-600">{(pendentes.data ?? 0).toLocaleString("pt-BR")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Sem endereço / não achado</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{(semEndereco.data ?? 0).toLocaleString("pt-BR")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><XCircle className="h-4 w-4 text-red-600" /> Erros</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-red-600">{(erros.data ?? 0).toLocaleString("pt-BR")}</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Cobertura geral</CardTitle></CardHeader>
        <CardContent>
          <Progress value={pct} />
          <p className="text-xs text-muted-foreground mt-2">{pct}% dos candidatos ativos com coordenadas válidas.</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Últimos lotes (por minuto)</CardTitle></CardHeader>
          <CardContent>
            {lotes.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (lotes.data || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lote processado nas últimas 6h.</p>
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead className="text-right">Processados</TableHead><TableHead className="text-right">OK</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(lotes.data || []).map((l) => (
                    <TableRow key={l.minuto}>
                      <TableCell>{formatDistanceToNow(new Date(l.minuto), { addSuffix: true, locale: ptBR })}</TableCell>
                      <TableCell className="text-right font-mono">{l.total}</TableCell>
                      <TableCell className="text-right font-mono text-green-600">{l.ok}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Últimos candidatos geocodificados</CardTitle></CardHeader>
          <CardContent>
            {ultimas.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Bairro</TableHead><TableHead>Status</TableHead><TableHead>Coord.</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(ultimas.data || []).map((c: any) => (
                    <TableRow key={c.id}>
                      <TableCell className="text-xs">{c.nome_completo}</TableCell>
                      <TableCell className="text-xs">{c.bairro || c.cidade || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={c.geo_status === "ok" ? "default" : c.geo_status === "erro" ? "destructive" : "outline"}>
                          {c.geo_status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {c.latitude != null && c.longitude != null ? (
                          <a href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer" className="text-primary underline">
                            {Number(c.latitude).toFixed(3)}, {Number(c.longitude).toFixed(3)}
                          </a>
                        ) : "—"}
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