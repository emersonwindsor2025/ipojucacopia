import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Send, Loader2, Search, Bot } from "lucide-react";
import { toast } from "sonner";

const TIPO_LABEL: Record<string, string> = {
  matinal: "Matinal",
  alerta_inatividade: "Inatividade",
  alerta_marco: "Marco",
  alerta_vaga: "Vaga",
  conquista: "Conquista",
};

export function CoachIAPanel() {
  const [busca, setBusca] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<string>("todos");
  const [exec, setExec] = useState<null | "diario" | "alertas">(null);

  const { data: mensagens, refetch } = useQuery({
    queryKey: ["coach-msgs-secretaria", tipoFiltro],
    queryFn: async () => {
      let q = supabase
        .from("coach_mensagens")
        .select("*, candidatos(nome_completo, email)")
        .order("criada_em", { ascending: false })
        .limit(300);
      if (tipoFiltro !== "todos") q = q.eq("tipo", tipoFiltro);
      return (await q).data ?? [];
    },
  });

  const filtradas = (mensagens ?? []).filter((m: any) => {
    if (!busca) return true;
    const b = busca.toLowerCase();
    return (
      m.titulo?.toLowerCase().includes(b) ||
      m.mensagem?.toLowerCase().includes(b) ||
      (m.candidatos as any)?.nome_completo?.toLowerCase().includes(b)
    );
  });

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const hojeIso = hoje.toISOString();
  const enviadasHoje = (mensagens ?? []).filter((m: any) => m.criada_em >= hojeIso).length;
  const lidasPct = mensagens?.length
    ? Math.round((mensagens.filter((m: any) => m.lida).length / mensagens.length) * 100)
    : 0;
  const porTipo = (mensagens ?? []).reduce((acc: any, m: any) => {
    acc[m.tipo] = (acc[m.tipo] ?? 0) + 1; return acc;
  }, {});

  const executar = async (fn: "coach-ia-diario" | "coach-ia-alertas") => {
    setExec(fn === "coach-ia-diario" ? "diario" : "alertas");
    try {
      const { data, error } = await supabase.functions.invoke(fn, { body: {} });
      if (error) throw error;
      toast.success(`Executado: ${data?.enviadas ?? 0} mensagens geradas`);
      refetch();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setExec(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="h-6 w-6 text-secondary" /> Agente Coach IA
          </h2>
          <p className="text-sm text-muted-foreground">Acompanha desenvolvimento de candidatos com mensagens diárias e alertas.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => executar("coach-ia-diario")} disabled={exec !== null}>
            {exec === "diario" ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Sparkles className="h-3 w-3 mr-1" />}
            Disparar matinais
          </Button>
          <Button variant="outline" size="sm" onClick={() => executar("coach-ia-alertas")} disabled={exec !== null}>
            {exec === "alertas" ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Send className="h-3 w-3 mr-1" />}
            Rodar alertas
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Enviadas hoje</p><p className="text-2xl font-bold text-primary">{enviadasHoje}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total (300 últimas)</p><p className="text-2xl font-bold">{mensagens?.length ?? 0}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">% lidas</p><p className="text-2xl font-bold text-accent">{lidasPct}%</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tipos</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(porTipo).map(([k, v]: any) => <Badge key={k} variant="secondary" className="text-[10px]">{TIPO_LABEL[k] ?? k}: {v}</Badge>)}
          </div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de mensagens</CardTitle>
          <div className="flex gap-2 mt-2">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por candidato, título ou conteúdo…" value={busca} onChange={e => setBusca(e.target.value)} className="pl-8" />
            </div>
            <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                {Object.entries(TIPO_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[60vh] overflow-y-auto">
          {filtradas.map((m: any) => (
            <div key={m.id} className="border rounded p-3">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <Badge variant="outline" className="text-[10px]">{TIPO_LABEL[m.tipo] ?? m.tipo}</Badge>
                <p className="font-semibold text-sm flex-1">{m.titulo}</p>
                <span className="text-[10px] text-muted-foreground">{new Date(m.criada_em).toLocaleString("pt-BR")}</span>
                {m.lida ? <Badge className="bg-accent/20 text-accent text-[10px]">Lida</Badge> : <Badge variant="secondary" className="text-[10px]">Não lida</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mb-1">→ {(m.candidatos as any)?.nome_completo} ({(m.candidatos as any)?.email})</p>
              <p className="text-sm whitespace-pre-wrap">{m.mensagem}</p>
            </div>
          ))}
          {!filtradas.length && <p className="text-center text-sm text-muted-foreground py-8">Nenhuma mensagem encontrada.</p>}
        </CardContent>
      </Card>
    </div>
  );
}