import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, MessageSquare, User, Clock, Headphones, ArrowLeft, Sparkles, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useDebounce } from "@/hooks/useDebounce";

interface VwItem {
  id: string;
  protocolo: string;
  data: string;
  cidadao_cpf: string;
  cidadao_nome: string;
  canal: "presencial" | "whatsapp";
  motivo: string;
  encaminhamento: string;
  resumo_ia: string | null;
  atendente_id: string;
  atendente_nome: string | null;
  duracao_segundos: number | null;
  nps_nota: number | null;
}

interface Detalhe {
  relato: string;
  observacoes: string | null;
  resumo_ia: string | null;
  confianca_ia: string | null;
  iniciado_em: string;
  finalizado_em: string | null;
  nps_status: string | null;
  nps_nota: number | null;
}

const fmtDateTime = (iso: string) => { try { return new Date(iso).toLocaleString("pt-BR"); } catch { return iso; } };
const fmtDur = (s: number | null) => {
  if (!s && s !== 0) return "—";
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const r = (s % 60).toString().padStart(2, "0");
  return `${m}:${r}`;
};
const onlyDigits = (v: string) => v.replace(/\D/g, "");
const maskCpf = (v: string) => v.replace(/\D/g, "").slice(0, 11)
  .replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");

function CanalBadge({ canal }: { canal: string }) {
  if (canal === "whatsapp") {
    return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300"><MessageSquare className="h-3 w-3 mr-1" />WhatsApp</Badge>;
  }
  return <Badge variant="outline" className="bg-[#0E6655]/10 text-[#0E6655] border-[#0E6655]/30"><User className="h-3 w-3 mr-1" />Presencial</Badge>;
}

export default function AtendimentosHistorico() {
  const [busca, setBusca] = useState("");
  const [atendenteId, setAtendenteId] = useState<string>("todos");
  const [dataIni, setDataIni] = useState<string>("");
  const [dataFim, setDataFim] = useState<string>("");
  const [aberto, setAberto] = useState<VwItem | null>(null);
  const buscaDeb = useDebounce(busca, 300);

  // Lista principal
  const { data: itens = [], isLoading } = useQuery({
    queryKey: ["atend-hist", buscaDeb, atendenteId, dataIni, dataFim],
    queryFn: async () => {
      let q = supabase
        .from("vw_historico_atendimentos" as any)
        .select("id, protocolo, data, cidadao_cpf, cidadao_nome, canal, motivo, encaminhamento, resumo_ia, atendente_id, atendente_nome, duracao_segundos, nps_nota")
        .order("data", { ascending: false })
        .limit(500);

      if (atendenteId && atendenteId !== "todos") q = q.eq("atendente_id", atendenteId);
      if (dataIni) q = q.gte("data", new Date(dataIni + "T00:00:00").toISOString());
      if (dataFim) q = q.lte("data", new Date(dataFim + "T23:59:59").toISOString());

      if (buscaDeb.trim()) {
        const term = buscaDeb.trim();
        const digits = onlyDigits(term);
        if (digits.length >= 3 && digits.length <= 11) {
          q = q.ilike("cidadao_cpf", `%${digits}%`);
        } else {
          q = q.ilike("cidadao_nome", `%${term}%`);
        }
      }

      const { data, error } = await q;
      if (error) throw error;
      return (data as any as VwItem[]) || [];
    },
  });

  // Lista de atendentes para o filtro (distintos sobre os últimos 500)
  const atendentes = useMemo(() => {
    const map = new Map<string, string>();
    itens.forEach((i) => map.set(i.atendente_id, i.atendente_nome || "—"));
    return Array.from(map.entries()).map(([id, nome]) => ({ id, nome }));
  }, [itens]);

  // Detalhe
  const { data: detalhe } = useQuery<Detalhe | null>({
    queryKey: ["atend-detalhe", aberto?.id],
    enabled: !!aberto?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("atendimentos" as any)
        .select("relato, observacoes, resumo_ia, confianca_ia, iniciado_em, finalizado_em, nps_status, nps_nota")
        .eq("id", aberto!.id)
        .maybeSingle();
      return (data as any) || null;
    },
  });

  const limparFiltros = () => { setBusca(""); setAtendenteId("todos"); setDataIni(""); setDataFim(""); };

  return (
    <div className="min-h-screen bg-muted/30 pb-8">
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="container flex h-14 items-center justify-between gap-2 px-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" asChild><Link to="/secretaria"><ArrowLeft className="h-5 w-5" /></Link></Button>
            <Headphones className="h-5 w-5 text-[#0E6655]" />
            <h1 className="font-semibold">Histórico de atendimentos</h1>
          </div>
          <Button asChild size="sm" className="bg-[#E67E22] hover:bg-[#E67E22]/90">
            <Link to="/atendimentos/novo">+ Novo</Link>
          </Button>
        </div>
      </header>

      <main className="container max-w-4xl px-3 py-4 space-y-4">
        {/* Filtros */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Filter className="h-4 w-4" /> Filtros</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Buscar por CPF ou nome</Label>
              <div className="relative mt-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Digite CPF (números) ou nome do cidadão" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Atendente</Label>
                <Select value={atendenteId} onValueChange={setAtendenteId}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {atendentes.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data inicial</Label>
                <Input type="date" className="mt-1" value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
              </div>
              <div>
                <Label>Data final</Label>
                <Input type="date" className="mt-1" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">{itens.length} resultado(s)</span>
              <Button variant="ghost" size="sm" onClick={limparFiltros}>Limpar filtros</Button>
            </div>
          </CardContent>
        </Card>

        {/* Lista */}
        <div className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground text-center py-8">Carregando…</p>}
          {!isLoading && itens.length === 0 && (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">Nenhum atendimento encontrado.</CardContent></Card>
          )}
          {itens.map((it) => (
            <button key={it.id} onClick={() => setAberto(it)} className="w-full text-left">
              <Card className="hover:border-[#1A5276]/40 transition">
                <CardContent className="py-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CanalBadge canal={it.canal} />
                      <span className="font-semibold">{it.cidadao_nome}</span>
                      <span className="text-xs text-muted-foreground">CPF {maskCpf(it.cidadao_cpf)}</span>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDateTime(it.data)}</span>
                  </div>
                  <div className="text-sm">
                    <span className="font-medium text-[#1A5276]">{it.motivo}</span>
                    <span className="mx-1 text-muted-foreground">→</span>
                    <span>{it.encaminhamento}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Atendente: {it.atendente_nome || "—"}</span>
                    <span className="flex items-center gap-3">
                      {it.nps_nota !== null && (
                        <span className="flex items-center gap-1 text-amber-700"><Star className="h-3 w-3 fill-amber-500 text-amber-500" />{it.nps_nota}</span>
                      )}
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{fmtDur(it.duracao_segundos)}</span>
                      <span className="font-mono">{it.protocolo}</span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      </main>

      {/* Drawer de detalhe */}
      <Sheet open={!!aberto} onOpenChange={(o) => !o && setAberto(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {aberto && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Headphones className="h-5 w-5 text-[#0E6655]" />
                  {aberto.cidadao_nome}
                </SheetTitle>
                <SheetDescription className="flex items-center gap-2">
                  <CanalBadge canal={aberto.canal} />
                  <span className="font-mono text-xs">{aberto.protocolo}</span>
                </SheetDescription>
              </SheetHeader>

              <div className="mt-4 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><div className="text-muted-foreground">CPF</div><div className="font-medium">{maskCpf(aberto.cidadao_cpf)}</div></div>
                  <div><div className="text-muted-foreground">Data</div><div className="font-medium">{fmtDateTime(aberto.data)}</div></div>
                  <div><div className="text-muted-foreground">Atendente</div><div className="font-medium">{aberto.atendente_nome || "—"}</div></div>
                  <div><div className="text-muted-foreground">Duração</div><div className="font-medium">{fmtDur(aberto.duracao_segundos)}</div></div>
                </div>
                <Separator />
                <div className="rounded-md border p-2">
                  <div className="text-xs text-muted-foreground">Motivo</div>
                  <div className="font-medium text-[#1A5276]">{aberto.motivo}</div>
                  <div className="text-xs text-muted-foreground mt-2">Encaminhamento</div>
                  <div className="font-medium">{aberto.encaminhamento}</div>
                </div>

                {(detalhe?.resumo_ia || aberto.resumo_ia) && (
                  <div className="rounded-md border border-amber-300 bg-amber-50/60 p-3">
                    <div className="flex items-center gap-2 text-xs text-amber-900 font-medium mb-1">
                      <Sparkles className="h-3.5 w-3.5" /> Resumo da IA
                      {detalhe?.confianca_ia && <Badge variant="outline" className="ml-auto bg-white text-amber-900 border-amber-300">{detalhe.confianca_ia}</Badge>}
                    </div>
                    <p className="text-sm text-amber-900">{detalhe?.resumo_ia || aberto.resumo_ia}</p>
                  </div>
                )}

                {detalhe?.relato && (
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Relato completo</div>
                    <p className="rounded-md bg-muted p-2 whitespace-pre-wrap">{detalhe.relato}</p>
                  </div>
                )}

                {detalhe?.observacoes && (
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Observações</div>
                    <p className="rounded-md bg-muted p-2 whitespace-pre-wrap">{detalhe.observacoes}</p>
                  </div>
                )}

                <Separator />
                <div className="rounded-md border p-2">
                  <div className="text-xs text-muted-foreground mb-1">NPS</div>
                  {detalhe?.nps_nota !== null && detalhe?.nps_nota !== undefined ? (
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                      <span className="font-semibold">{detalhe.nps_nota}/10</span>
                      <Badge variant="outline">{detalhe.nps_status || "respondido"}</Badge>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Status: {detalhe?.nps_status || "pendente"}</span>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}