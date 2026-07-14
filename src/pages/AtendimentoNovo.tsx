import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, Search, User, Phone, MapPin, Clock, ArrowLeft, ArrowRight, CheckCircle2, Loader2, AlertCircle, MessageSquare, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const MOTIVOS = [
  "Busca por emprego",
  "Orientação profissional",
  "Atualização cadastral",
  "Qualificação / cursos",
  "Informação sobre vagas",
  "Apoio a empreendedor",
  "Outros",
] as const;

const ENCAMINHAMENTOS = [
  "Indicação a vaga",
  "Inscrição em qualificação",
  "Atualização de cadastro",
  "Encaminhamento ao SINE",
  "Orientação realizada",
  "Agendamento de retorno",
] as const;

type Canal = "presencial" | "whatsapp";
type Confianca = "alta" | "media" | "baixa";

interface Cidadao {
  candidato_id: string | null;
  cpf: string;
  nome: string;
  bairro?: string | null;
  cidade?: string | null;
  telefone?: string | null;
  status?: string | null;
  novo: boolean;
}

interface HistoricoItem {
  id: string;
  data: string;
  motivo: string;
  encaminhamento: string;
  atendente_nome: string | null;
}

const maskCpf = (v: string) =>
  v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
const onlyDigits = (v: string) => v.replace(/\D/g, "");
const maskCep = (v: string) => v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
const maskFone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3").trim().replace(/-$/, "");
  return d.replace(/(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3").trim().replace(/-$/, "");
};

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
function fmtDateTime(iso: string) {
  try { return new Date(iso).toLocaleString("pt-BR"); } catch { return iso; }
}

function genProtocolo() {
  const year = new Date().getFullYear();
  const n = Math.floor(1000 + Math.random() * 9000);
  return `AT-${year}-${n}`;
}

export default function AtendimentoNovo() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [iniciadoEm] = useState(() => new Date().toISOString());
  const [tickSec, setTickSec] = useState(0);

  // Passo 1
  const [canal, setCanal] = useState<Canal>("presencial");
  const [cpfInput, setCpfInput] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [cidadao, setCidadao] = useState<Cidadao | null>(null);
  const [cadastroRapido, setCadastroRapido] = useState({ nome: "", telefone: "", cep: "", bairro: "", cidade: "" });
  const [cepBusy, setCepBusy] = useState(false);
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);
  const [historicoTotal, setHistoricoTotal] = useState(0);

  // Passo 2/3
  const [relato, setRelato] = useState("");
  const [iaBusy, setIaBusy] = useState(false);
  const [iaErro, setIaErro] = useState(false);
  const [resumo, setResumo] = useState("");
  const [motivo, setMotivo] = useState<string>("");
  const [encaminhamento, setEncaminhamento] = useState<string>("");
  const [observacoes, setObservacoes] = useState("");
  const [confianca, setConfianca] = useState<Confianca | null>(null);

  // Passo 4
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState<null | {
    protocolo: string; finalizado_em: string; duracao_segundos: number;
  }>(null);

  // Cronômetro
  useEffect(() => {
    if (salvo) return;
    const t = setInterval(() => {
      setTickSec(Math.floor((Date.now() - new Date(iniciadoEm).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [iniciadoEm, salvo]);

  // Histórico do cidadão
  useEffect(() => {
    const cpfDigits = onlyDigits(cidadao?.cpf ?? "");
    if (!cpfDigits) { setHistorico([]); setHistoricoTotal(0); return; }
    (async () => {
      const { data, count } = await supabase
        .from("vw_historico_atendimentos" as any)
        .select("id, data, motivo, encaminhamento, atendente_nome", { count: "exact" })
        .eq("cidadao_cpf", cpfDigits)
        .order("data", { ascending: false })
        .limit(3);
      setHistorico((data as any) || []);
      setHistoricoTotal(count || 0);
    })();
  }, [cidadao?.cpf]);

  const buscarCpf = async () => {
    const cpf = onlyDigits(cpfInput);
    if (cpf.length !== 11) {
      toast({ title: "CPF inválido", description: "Informe 11 dígitos.", variant: "destructive" });
      return;
    }
    setBuscando(true);
    try {
      // Busca via cadastros_mutirao (única tabela com CPF associada a candidato)
      const { data: cad } = await supabase
        .from("cadastros_mutirao")
        .select("nome, telefone, bairro, cidade, candidato_id")
        .eq("cpf", cpf)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      let nome = cad?.nome || "";
      let bairro = cad?.bairro || null;
      let cidade = cad?.cidade || null;
      let telefone = cad?.telefone || null;
      let status: string | null = null;
      const candidatoId: string | null = cad?.candidato_id || null;

      if (candidatoId) {
        const { data: cnd } = await supabase
          .from("candidatos")
          .select("id, nome_completo, bairro, cidade, telefone, status")
          .eq("id", candidatoId)
          .maybeSingle();
        if (cnd) {
          nome = cnd.nome_completo || nome;
          bairro = cnd.bairro || bairro;
          cidade = cnd.cidade || cidade;
          telefone = cnd.telefone || telefone;
          status = cnd.status || null;
        }
      }

      if (nome) {
        setCidadao({ candidato_id: candidatoId, cpf, nome, bairro, cidade, telefone, status, novo: false });
        toast({ title: "Cidadão localizado", description: nome });
      } else {
        setCidadao(null);
        setCadastroRapido({ nome: "", telefone: "", cep: "", bairro: "", cidade: "" });
        toast({ title: "Não localizado", description: "Use o cadastro rápido abaixo." });
      }
    } catch (e: any) {
      toast({ title: "Erro ao buscar", description: e.message, variant: "destructive" });
    } finally {
      setBuscando(false);
    }
  };

  const buscarCep = async () => {
    const cep = onlyDigits(cadastroRapido.cep);
    if (cep.length !== 8) return;
    setCepBusy(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const d = await r.json();
      if (d?.erro) {
        toast({ title: "CEP não encontrado", variant: "destructive" });
      } else {
        setCadastroRapido((p) => ({ ...p, bairro: d.bairro || "", cidade: d.localidade || "" }));
      }
    } catch {
      toast({ title: "Falha ao consultar CEP", variant: "destructive" });
    } finally {
      setCepBusy(false);
    }
  };

  const usarCadastroRapido = () => {
    const cpf = onlyDigits(cpfInput);
    if (!cadastroRapido.nome.trim() || cpf.length !== 11) {
      toast({ title: "Preencha nome e CPF" });
      return;
    }
    setCidadao({
      candidato_id: null,
      cpf,
      nome: cadastroRapido.nome.trim(),
      bairro: cadastroRapido.bairro || null,
      cidade: cadastroRapido.cidade || null,
      telefone: cadastroRapido.telefone || null,
      status: null,
      novo: true,
    });
  };

  const classificar = async () => {
    if (relato.trim().length < 8) {
      toast({ title: "Relato muito curto", description: "Mínimo 8 caracteres.", variant: "destructive" });
      return;
    }
    setIaBusy(true);
    setIaErro(false);
    try {
      const { data, error } = await supabase.functions.invoke("classificar-atendimento", {
        body: { relato: relato.trim() },
      });
      if (error || !data || (data as any).erro) {
        setIaErro(true);
        toast({ title: "IA indisponível", description: "Preencha manualmente." });
      } else {
        const d = data as any;
        setResumo(d.resumo || "");
        setMotivo(d.motivo || "");
        setEncaminhamento(d.encaminhamento || "");
        setConfianca(d.confianca || "baixa");
      }
      setStep(3);
    } catch {
      setIaErro(true);
      setStep(3);
    } finally {
      setIaBusy(false);
    }
  };

  const pularIa = () => {
    setIaErro(true);
    setStep(3);
  };

  const salvar = async () => {
    if (!user || !cidadao) return;
    if (!motivo || !encaminhamento || !resumo.trim()) {
      toast({ title: "Campos obrigatórios", description: "Preencha resumo, motivo e encaminhamento.", variant: "destructive" });
      return;
    }
    setSalvando(true);
    const finalizado_em = new Date().toISOString();
    const duracao_segundos = Math.max(1, Math.floor((new Date(finalizado_em).getTime() - new Date(iniciadoEm).getTime()) / 1000));

    let lastErr: any = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const protocolo = genProtocolo();
      const payload: any = {
        protocolo,
        atendente_id: user.id,
        cidadao_id: cidadao.candidato_id,
        cidadao_cpf: cidadao.cpf,
        cidadao_nome: cidadao.nome,
        cidadao_telefone: cidadao.telefone || null,
        novo_cidadao: cidadao.novo,
        canal,
        relato: relato.trim(),
        resumo_ia: resumo.trim(),
        motivo,
        encaminhamento,
        confianca_ia: confianca,
        observacoes: observacoes.trim() || null,
        iniciado_em: iniciadoEm,
        finalizado_em,
        duracao_segundos,
      };
      const { data: inserted, error } = await supabase
        .from("atendimentos" as any)
        .insert(payload)
        .select("id")
        .single();
      if (!error) {
        setSalvo({ protocolo, finalizado_em, duracao_segundos });
        setStep(5);
        setSalvando(false);
        // Dispara confirmação por WhatsApp/SMS em segundo plano (sem bloquear UX)
        const newId = (inserted as any)?.id;
        if (newId) {
          supabase.functions
            .invoke("enviar-confirmacao-atendimento", { body: { atendimento_id: newId } })
            .catch((e) => console.warn("confirmação não enviada", e));
        }
        return;
      }
      lastErr = error;
      if (!String(error.message).toLowerCase().includes("duplicate")) break;
    }
    setSalvando(false);
    toast({ title: "Erro ao salvar", description: lastErr?.message || "Tente novamente.", variant: "destructive" });
  };

  const reiniciar = () => {
    window.location.reload();
  };

  const podeAvancarP1 = !!cidadao;
  const podeAvancarP3 = !!resumo.trim() && !!motivo && !!encaminhamento;

  const confiancaBadge = useMemo(() => {
    if (!confianca) return null;
    const map: Record<Confianca, string> = {
      alta: "bg-emerald-100 text-emerald-800 border-emerald-300",
      media: "bg-amber-100 text-amber-800 border-amber-300",
      baixa: "bg-rose-100 text-rose-800 border-rose-300",
    };
    return <Badge variant="outline" className={map[confianca]}>Confiança {confianca}</Badge>;
  }, [confianca]);

  return (
    <div className="min-h-screen bg-muted/30 pb-28">
      {/* Topbar */}
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="container flex h-14 items-center justify-between gap-2 px-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-[#0E6655]" />
              <h1 className="font-semibold">Novo atendimento</h1>
            </div>
          </div>
          {!salvo && (
            <Badge variant="outline" className="bg-[#0E6655]/10 text-[#0E6655] border-[#0E6655]/30">
              Etapa {step}/4
            </Badge>
          )}
        </div>
        {/* Steps progress */}
        {!salvo && (
          <div className="container px-3 pb-2">
            <div className="flex gap-1">
              {[1,2,3,4].map((s) => (
                <div key={s} className={`h-1.5 flex-1 rounded-full ${step >= (s as any) ? "bg-[#1A5276]" : "bg-muted"}`} />
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="container max-w-2xl px-3 py-4 space-y-4">
        {/* PASSO 1 */}
        {step === 1 && (
          <>
            <Card>
              <CardHeader><CardTitle className="text-base">Canal do atendimento</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={canal === "presencial" ? "default" : "outline"}
                    className={canal === "presencial" ? "bg-[#1A5276] hover:bg-[#1A5276]/90" : ""}
                    onClick={() => setCanal("presencial")}
                  >
                    <User className="mr-2 h-4 w-4" /> Presencial
                  </Button>
                  <Button
                    type="button"
                    variant={canal === "whatsapp" ? "default" : "outline"}
                    className={canal === "whatsapp" ? "bg-[#1A5276] hover:bg-[#1A5276]/90" : ""}
                    onClick={() => setCanal("whatsapp")}
                  >
                    <MessageSquare className="mr-2 h-4 w-4" /> WhatsApp
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Identificar cidadão</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label htmlFor="cpf">CPF</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="cpf" inputMode="numeric" placeholder="000.000.000-00"
                      value={cpfInput} onChange={(e) => setCpfInput(maskCpf(e.target.value))}
                    />
                    <Button onClick={buscarCpf} disabled={buscando} className="bg-[#1A5276] hover:bg-[#1A5276]/90">
                      {buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {cidadao && !cidadao.novo && (
                  <div className="rounded-lg border border-[#0E6655]/30 bg-[#0E6655]/5 p-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{cidadao.nome}</p>
                        <p className="text-sm text-muted-foreground">
                          {[cidadao.bairro, cidadao.cidade].filter(Boolean).join(" · ") || "Endereço não informado"}
                        </p>
                        {cidadao.telefone && <p className="text-sm text-muted-foreground"><Phone className="inline h-3 w-3 mr-1" />{cidadao.telefone}</p>}
                      </div>
                      {cidadao.status && <Badge variant="outline">{cidadao.status}</Badge>}
                    </div>
                  </div>
                )}

                {cidadao && cidadao.novo && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                    <p className="font-semibold text-amber-900">{cidadao.nome} <Badge className="ml-1 bg-amber-200 text-amber-900 hover:bg-amber-200">novo</Badge></p>
                    <p className="text-sm text-amber-800">CPF {maskCpf(cidadao.cpf)}</p>
                  </div>
                )}

                {!cidadao && cpfInput && onlyDigits(cpfInput).length === 11 && !buscando && (
                  <div className="rounded-lg border bg-card p-3 space-y-2">
                    <p className="text-sm font-medium">Cadastro rápido</p>
                    <Input placeholder="Nome completo" value={cadastroRapido.nome}
                      onChange={(e) => setCadastroRapido((p) => ({ ...p, nome: e.target.value }))} />
                    <Input placeholder="Telefone" inputMode="tel" value={cadastroRapido.telefone}
                      onChange={(e) => setCadastroRapido((p) => ({ ...p, telefone: maskFone(e.target.value) }))} />
                    <div className="flex gap-2">
                      <Input placeholder="CEP" inputMode="numeric" value={cadastroRapido.cep}
                        onChange={(e) => setCadastroRapido((p) => ({ ...p, cep: maskCep(e.target.value) }))}
                        onBlur={buscarCep} />
                      <Button variant="outline" onClick={buscarCep} disabled={cepBusy}>
                        {cepBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Bairro" value={cadastroRapido.bairro}
                        onChange={(e) => setCadastroRapido((p) => ({ ...p, bairro: e.target.value }))} />
                      <Input placeholder="Cidade" value={cadastroRapido.cidade}
                        onChange={(e) => setCadastroRapido((p) => ({ ...p, cidade: e.target.value }))} />
                    </div>
                    <Button className="w-full bg-[#E67E22] hover:bg-[#E67E22]/90" onClick={usarCadastroRapido}>
                      Usar este cidadão
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {cidadao && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>Histórico</span>
                    <Badge variant="outline">{historicoTotal} atend.</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {historico.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Sem atendimentos anteriores.</p>
                  ) : historico.map((h) => (
                    <div key={h.id} className="rounded-md border p-2 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium">{h.motivo}</span>
                        <span className="text-muted-foreground text-xs">{fmtDateTime(h.data)}</span>
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {h.encaminhamento} · {h.atendente_nome || "—"}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* PASSO 2 */}
        {step === 2 && (
          <Card>
            <CardHeader><CardTitle className="text-base">O que o cidadão procurou?</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={8}
                placeholder="Descreva em texto livre o motivo do atendimento, o que o cidadão relatou e o que foi tratado..."
                value={relato}
                onChange={(e) => setRelato(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={classificar}
                  disabled={iaBusy || relato.trim().length < 8}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
                >
                  {iaBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                  Classificar com IA
                </Button>
                <Button variant="outline" onClick={pularIa} disabled={relato.trim().length < 8}>
                  Preencher manualmente
                </Button>
              </div>
              <p className="text-xs text-muted-foreground italic">IA informa, Secretaria decide.</p>
            </CardContent>
          </Card>
        )}

        {/* PASSO 3 */}
        {step === 3 && (
          <>
            <Card className="border-amber-300 bg-amber-50/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-amber-900">
                  <Sparkles className="h-4 w-4" />
                  {iaErro ? "Preenchimento manual" : "A IA sugeriu"}
                  <span className="ml-auto">{confiancaBadge}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {iaErro ? (
                  <p className="text-sm text-amber-900 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" /> A IA não respondeu. Preencha os campos abaixo manualmente.
                  </p>
                ) : (
                  <p className="text-sm text-amber-900">{resumo || "—"}</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 pt-4">
                <div>
                  <Label>Resumo</Label>
                  <Textarea rows={2} value={resumo} onChange={(e) => setResumo(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Motivo</Label>
                  <Select value={motivo} onValueChange={setMotivo}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
                    <SelectContent>
                      {MOTIVOS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Encaminhamento</Label>
                  <Select value={encaminhamento} onValueChange={setEncaminhamento}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione o encaminhamento" /></SelectTrigger>
                    <SelectContent>
                      {ENCAMINHAMENTOS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Observações</Label>
                  <Textarea rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className="mt-1" placeholder="(opcional)" />
                </div>

                <Separator />
                <div className="text-xs text-muted-foreground flex justify-between">
                  <span>Início: {fmtDateTime(iniciadoEm)}</span>
                  <span>Duração: {fmtDuration(tickSec)}</span>
                </div>
                <p className="text-xs text-muted-foreground italic">IA informa, Secretaria decide.</p>
              </CardContent>
            </Card>
          </>
        )}

        {/* PASSO 4 — revisão final */}
        {step === 4 && cidadao && (
          <Card>
            <CardHeader><CardTitle className="text-base">Confirmar atendimento</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Canal</span><span className="font-medium">{canal === "presencial" ? "Presencial" : "WhatsApp"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cidadão</span><span className="font-medium text-right">{cidadao.nome}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">CPF</span><span className="font-medium">{maskCpf(cidadao.cpf)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Motivo</span><span className="font-medium text-right">{motivo}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Encaminhamento</span><span className="font-medium text-right">{encaminhamento}</span></div>
              <Separator className="my-2" />
              <div className="text-muted-foreground">Resumo</div>
              <p className="rounded bg-muted p-2 text-sm">{resumo}</p>
              {observacoes && (<><div className="text-muted-foreground mt-2">Observações</div><p className="rounded bg-muted p-2 text-sm">{observacoes}</p></>)}
              <Separator className="my-2" />
              <div className="flex justify-between text-xs"><span>Início</span><span>{fmtDateTime(iniciadoEm)}</span></div>
              <div className="flex justify-between text-xs"><span>Duração até agora</span><span>{fmtDuration(tickSec)}</span></div>
            </CardContent>
          </Card>
        )}

        {/* PASSO 5 — sucesso */}
        {step === 5 && salvo && cidadao && (
          <Card className="border-emerald-300 bg-emerald-50/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" /> Atendimento registrado
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="rounded-lg bg-white p-3 border">
                <div className="text-xs text-muted-foreground">Protocolo</div>
                <div className="text-xl font-bold text-[#1A5276]">{salvo.protocolo}</div>
              </div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cidadão</span><span className="font-medium text-right">{cidadao.nome}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Canal</span><span className="font-medium">{canal === "presencial" ? "Presencial" : "WhatsApp"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Motivo</span><span className="font-medium text-right">{motivo}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Encaminhamento</span><span className="font-medium text-right">{encaminhamento}</span></div>
              <Separator className="my-2" />
              <div className="flex justify-between"><span className="text-muted-foreground">Atendente</span><span className="font-medium text-right">{user?.user_metadata?.nome || user?.email}</span></div>
              {user?.id && <div className="flex justify-between text-xs"><span className="text-muted-foreground">Matrícula</span><span className="font-mono">{user.id.slice(0,8)}</span></div>}
              <div className="flex justify-between text-xs"><span>Início</span><span>{fmtDateTime(iniciadoEm)}</span></div>
              <div className="flex justify-between text-xs"><span>Fim</span><span>{fmtDateTime(salvo.finalizado_em)}</span></div>
              <div className="flex justify-between text-xs"><span>Duração</span><span>{fmtDuration(salvo.duracao_segundos)}</span></div>
              <Button onClick={reiniciar} className="w-full mt-3 bg-[#1A5276] hover:bg-[#1A5276]/90">Novo atendimento</Button>
              <Button asChild variant="outline" className="w-full"><Link to="/secretaria">Voltar ao painel</Link></Button>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Rodapé fixo: cronômetro + navegação */}
      {!salvo && (
        <div className="fixed bottom-0 left-0 right-0 z-20 border-t bg-card safe-area-bottom">
          <div className="container max-w-2xl flex items-center justify-between gap-2 px-3 py-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-[#0E6655]" />
              <span className="font-mono font-semibold tabular-nums">{fmtDuration(tickSec)}</span>
            </div>
            <div className="flex gap-2">
              {step > 1 && (
                <Button variant="outline" size="sm" onClick={() => setStep((s) => (s - 1) as any)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              {step === 1 && (
                <Button size="sm" disabled={!podeAvancarP1} onClick={() => setStep(2)} className="bg-[#1A5276] hover:bg-[#1A5276]/90">
                  Próximo <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              )}
              {step === 3 && (
                <Button size="sm" disabled={!podeAvancarP3} onClick={() => setStep(4)} className="bg-[#1A5276] hover:bg-[#1A5276]/90">
                  Revisar <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              )}
              {step === 4 && (
                <Button size="sm" disabled={salvando} onClick={salvar} className="bg-[#E67E22] hover:bg-[#E67E22]/90">
                  {salvando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1 h-4 w-4" />}
                  Confirmar e salvar
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}