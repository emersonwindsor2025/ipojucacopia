import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, ArrowRight, CheckCircle2, Brain, Shield, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const PERFIL_LABELS: Record<string, string> = {
  executor: "Executor",
  comunicador: "Comunicador",
  planejador: "Planejador",
  analista: "Analista",
};

const PERFIL_DESCRICOES: Record<string, string> = {
  executor: "Você é orientado a resultados, gosta de desafios e assume responsabilidades com facilidade. Tem iniciativa e prefere ação a planejamento prolongado.",
  comunicador: "Você é sociável, entusiasmado e motiva as pessoas ao redor. Gosta de trabalhar em equipe e tem facilidade para se comunicar e convencer.",
  planejador: "Você é estável, confiável e valoriza segurança. Gosta de rotina, é paciente e um excelente ponto de apoio para a equipe.",
  analista: "Você é detalhista, organizado e metódico. Valoriza qualidade, precisão e segue regras e processos com rigor.",
};

const DISC_COLORS: Record<string, string> = {
  D: "bg-red-500",
  I: "bg-orange-500",
  S: "bg-green-500",
  C: "bg-blue-500",
};

export default function AvaliacaoComportamental() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"welcome" | "quiz" | "result">("welcome");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [consentimento, setConsentimento] = useState(false);
  const [avaliacaoId, setAvaliacaoId] = useState<string | null>(null);
  const [respostas, setRespostas] = useState<Record<string, string>>({});

  const { data: candidato } = useQuery({
    queryKey: ["meu-candidato", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("candidatos").select("id").eq("user_id", user!.id).maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const { data: questoes } = useQuery({
    queryKey: ["questoes-comportamentais"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_questionario_questoes_publicas" as any)
        .select("*")
        .eq("ativo", true)
        .order("ordem");
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: perfilExistente, refetch: refetchPerfil } = useQuery({
    queryKey: ["perfil-comportamental", candidato?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("perfis_comportamentais")
        .select("*")
        .eq("candidato_id", candidato!.id)
        .order("criado_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!candidato,
  });

  // Check for existing incomplete evaluation
  const { data: avaliacaoExistente } = useQuery({
    queryKey: ["avaliacao-existente", candidato?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("avaliacoes_comportamentais")
        .select("*")
        .eq("candidato_id", candidato!.id)
        .in("status", ["pendente", "em_andamento"])
        .order("iniciado_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!candidato,
  });

  useEffect(() => {
    if (perfilExistente) setPhase("result");
    if (avaliacaoExistente) {
      setAvaliacaoId(avaliacaoExistente.id);
      // Load saved answers
      supabase
        .from("respostas_comportamentais")
        .select("questao_id, resposta_escolhida")
        .eq("avaliacao_id", avaliacaoExistente.id)
        .then(({ data }) => {
          if (data) {
            const saved: Record<string, string> = {};
            data.forEach((r) => { saved[r.questao_id] = r.resposta_escolhida; });
            setRespostas(saved);
          }
        });
    }
  }, [perfilExistente, avaliacaoExistente]);

  const iniciarAvaliacao = useMutation({
    mutationFn: async () => {
      if (!candidato) throw new Error("Candidato não encontrado");
      const { data, error } = await supabase
        .from("avaliacoes_comportamentais")
        .insert({
          candidato_id: candidato.id,
          status: "em_andamento",
          iniciado_em: new Date().toISOString(),
          consentimento_lgpd: true,
          consentimento_em: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      setAvaliacaoId(id);
      setPhase("quiz");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const salvarResposta = async (questaoId: string, resposta: string) => {
    if (!avaliacaoId) return;
    setRespostas((prev) => ({ ...prev, [questaoId]: resposta }));

    // Upsert answer
    const existing = await supabase
      .from("respostas_comportamentais")
      .select("id")
      .eq("avaliacao_id", avaliacaoId)
      .eq("questao_id", questaoId)
      .maybeSingle();

    if (existing.data) {
      await supabase
        .from("respostas_comportamentais")
        .update({ resposta_escolhida: resposta })
        .eq("id", existing.data.id);
    } else {
      await supabase.from("respostas_comportamentais").insert({
        avaliacao_id: avaliacaoId,
        questao_id: questaoId,
        resposta_escolhida: resposta,
      });
    }
  };

  const concluirAvaliacao = useMutation({
    mutationFn: async () => {
      if (!avaliacaoId) throw new Error("Avaliação não encontrada");
      const { data, error } = await supabase.rpc("calcular_perfil_comportamental", {
        p_avaliacao_id: avaliacaoId,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Avaliação concluída!");
      refetchPerfil();
      setPhase("result");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const questao = questoes?.[currentIndex];
  const totalQuestoes = questoes?.length ?? 0;
  const respondidas = Object.keys(respostas).length;
  const todasRespondidas = respondidas === totalQuestoes;
  const isDISC = questao?.metodologia === "DISC";

  const opcoes = questao
    ? isDISC
      ? [
          { key: "A", text: questao.opcao_a },
          { key: "B", text: questao.opcao_b },
          { key: "C", text: questao.opcao_c },
          { key: "D", text: questao.opcao_d! },
        ]
      : [
          { key: "A", text: questao.opcao_a },
          { key: "B", text: questao.opcao_b },
          { key: "C", text: questao.opcao_c },
          { key: "D", text: questao.opcao_d! },
        ]
    : [];

  // Welcome screen
  if (phase === "welcome" && !perfilExistente) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="p-6 space-y-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Brain className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Vamos conhecer seu perfil profissional</h1>
              <p className="text-muted-foreground">
                Não existe resposta certa ou errada. Responda com honestidade — quanto mais verdadeiro,
                melhor a gente consegue te conectar com as vagas certas.
              </p>
              <div className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
                <Shield className="h-5 w-5 text-muted-foreground shrink-0" />
                <span>Leva cerca de <strong>15 minutos</strong></span>
              </div>

              <div className="flex items-start gap-3 text-left">
                <Checkbox
                  id="lgpd"
                  checked={consentimento}
                  onCheckedChange={(c) => setConsentimento(!!c)}
                />
                <label htmlFor="lgpd" className="text-sm text-muted-foreground cursor-pointer leading-tight">
                  Autorizo o uso dos meus dados comportamentais para fins de análise de perfil profissional,
                  conforme a Lei Geral de Proteção de Dados (LGPD). Posso solicitar a exclusão a qualquer momento.
                </label>
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={!consentimento || iniciarAvaliacao.isPending}
                onClick={() => {
                  if (avaliacaoExistente) {
                    setAvaliacaoId(avaliacaoExistente.id);
                    setPhase("quiz");
                  } else {
                    iniciarAvaliacao.mutate();
                  }
                }}
              >
                {iniciarAvaliacao.isPending ? "Iniciando..." : avaliacaoExistente ? "Continuar avaliação" : "Começar"}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Quiz screen
  if (phase === "quiz" && questao) {
    const selected = respostas[questao.id];
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 flex-col p-4">
          <div className="mx-auto w-full max-w-lg flex-1 flex flex-col">
            {/* Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>Questão {currentIndex + 1} de {totalQuestoes}</span>
                <Badge variant="outline">
                  {isDISC ? "DISC" : "Big Five"} — {questao.dimensao}
                </Badge>
              </div>
              <Progress value={((currentIndex + 1) / totalQuestoes) * 100} className="h-2" />
            </div>

            {/* Question */}
            <h2 className="text-lg font-semibold mb-6 leading-snug">{questao.enunciado}</h2>

            {/* Options */}
            <div className="space-y-3 flex-1">
              {opcoes.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => salvarResposta(questao.id, opt.key)}
                  className={`w-full text-left rounded-xl border-2 p-4 transition-all ${
                    selected === opt.key
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/30 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      selected === opt.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      {opt.key}
                    </span>
                    <span className="text-sm pt-1">{opt.text}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Navigation */}
            <div className="flex justify-between pt-6 pb-4">
              <Button
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => i - 1)}
              >
                <ArrowLeft className="mr-1 h-4 w-4" /> Anterior
              </Button>

              {currentIndex < totalQuestoes - 1 ? (
                <Button
                  disabled={!selected}
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Próxima <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  disabled={!todasRespondidas || concluirAvaliacao.isPending}
                  onClick={() => concluirAvaliacao.mutate()}
                  className="bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {concluirAvaliacao.isPending ? "Calculando..." : "Finalizar avaliação"}
                </Button>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Result screen
  if (phase === "result" && perfilExistente) {
    const p = perfilExistente;
    const discScores = [
      { key: "D", label: "Dominância", value: Number(p.score_d), color: "bg-red-500" },
      { key: "I", label: "Influência", value: Number(p.score_i), color: "bg-orange-500" },
      { key: "S", label: "Estabilidade", value: Number(p.score_s), color: "bg-green-500" },
      { key: "C", label: "Conformidade", value: Number(p.score_c), color: "bg-blue-500" },
    ];

    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 p-4">
          <div className="mx-auto max-w-lg space-y-6">
            <Card>
              <CardContent className="p-6 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                  <Sparkles className="h-8 w-8 text-accent" />
                </div>
                <h1 className="text-2xl font-bold">
                  Seu perfil é: <span className="text-primary">{PERFIL_LABELS[p.perfil_primario ?? ""] ?? p.perfil_primario}</span>
                </h1>
                {p.perfil_secundario && (
                  <p className="text-muted-foreground">
                    com traços de <strong>{PERFIL_LABELS[p.perfil_secundario] ?? p.perfil_secundario}</strong>
                  </p>
                )}
              </CardContent>
            </Card>

            {/* DISC Chart */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold">Perfil DISC</h3>
                {discScores.map((s) => (
                  <div key={s.key} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{s.label}</span>
                      <span className="font-bold">{s.value}%</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full ${s.color} transition-all`} style={{ width: `${s.value}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Description */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Sobre seu perfil</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {p.descricao_perfil || PERFIL_DESCRICOES[p.perfil_primario ?? "executor"]}
                </p>
              </CardContent>
            </Card>

            {/* Ideal areas */}
            {p.vagas_ideais && p.vagas_ideais.length > 0 && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-3">Áreas que combinam com você</h3>
                  <div className="flex flex-wrap gap-2">
                    {p.vagas_ideais.map((v: string) => (
                      <Badge key={v} variant="secondary" className="capitalize">{v}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Turnover risk */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Big Five</h3>
                <div className="space-y-2">
                  {[
                    { label: "Abertura", value: Number(p.bf_abertura) },
                    { label: "Conscienciosidade", value: Number(p.bf_consciencia) },
                    { label: "Extroversão", value: Number(p.bf_extroversao) },
                    { label: "Agradabilidade", value: Number(p.bf_agradabilidade) },
                    { label: "Estabilidade emocional", value: 100 - Number(p.bf_neuroticismo) },
                  ].map((b) => (
                    <div key={b.label} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{b.label}</span>
                        <span className="font-medium">{b.value}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${b.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => navigate("/candidato")}>
                Voltar ao painel
              </Button>
              <Button className="flex-1" onClick={() => { navigate("/candidato"); }}>
                Ver vagas disponíveis
              </Button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Seus resultados foram enviados para a secretaria de emprego.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // Loading
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <Header />
      <p className="text-muted-foreground">Carregando...</p>
    </div>
  );
}
