import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarIcon, Send, CalendarCheck, Rocket, GraduationCap,
  User, Briefcase, Sparkles, Loader2, ThumbsUp, ThumbsDown, AlertTriangle, CheckCircle2
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  candidatura: any;
  onScoreCalculated?: () => void;
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 70 ? "bg-accent" : value >= 50 ? "bg-secondary" : "bg-destructive";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}/100</span>
      </div>
      <Progress value={value} className={`h-2 [&>div]:${color}`} />
    </div>
  );
}

export function CandidatoDrawer({ open, onClose, candidatura, onScoreCalculated }: Props) {
  const queryClient = useQueryClient();
  const [parecer, setParecer] = useState("");
  const [entrevistaOpen, setEntrevistaOpen] = useState(false);
  const [encaminharOpen, setEncaminharOpen] = useState(false);
  const [entrevistaDate, setEntrevistaDate] = useState<Date>();
  const [entrevistaHora, setEntrevistaHora] = useState("09:00");
  const [entrevistaLocal, setEntrevistaLocal] = useState("");
  const [encaminharVagaId, setEncaminharVagaId] = useState("");
  const [encaminharParecer, setEncaminharParecer] = useState("");
  const [isCalculating, setIsCalculating] = useState(false);

  const candidato = candidatura?.candidatos as any;
  const scoreDetalhes = candidatura?.score_detalhes as any;

  const { data: acaoMutirao } = useQuery({
    queryKey: ["acao-mutirao", candidato?.acao_mutirao_id],
    enabled: !!candidato?.acao_mutirao_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("acoes_mutirao")
        .select("nome,tipo,data_inicio,data_fim")
        .eq("id", candidato.acao_mutirao_id)
        .maybeSingle();
      return data as any;
    },
  });

  const { data: vagasDisponiveis } = useQuery({
    queryKey: ["vagas-encaminhar"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vagas")
        .select("id, titulo, empresas(nome)")
        .eq("status", "aberta");
      if (error) throw error;
      return data;
    },
    enabled: encaminharOpen,
  });

  const salvarParecer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("candidaturas")
        .update({ parecer_secretaria: parecer })
        .eq("id", candidatura.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Parecer salvo!");
      queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] });
    },
  });

  const agendarEntrevista = useMutation({
    mutationFn: async () => {
      if (!entrevistaDate) throw new Error("Selecione uma data");
      const [h, m] = entrevistaHora.split(":").map(Number);
      const dt = new Date(entrevistaDate);
      dt.setHours(h, m);
      const { error: entError } = await supabase.from("entrevistas").insert({
        candidatura_id: candidatura.id,
        data_hora: dt.toISOString(),
        local: entrevistaLocal || null,
      });
      if (entError) throw entError;
      const { error: etapaError } = await supabase
        .from("candidaturas")
        .update({ etapa: "entrevista" })
        .eq("id", candidatura.id);
      if (etapaError) throw etapaError;
    },
    onSuccess: () => {
      toast.success("Entrevista agendada!");
      setEntrevistaOpen(false);
      queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const encaminharEmpresa = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("candidaturas")
        .update({
          etapa: "encaminhado",
          parecer_secretaria: encaminharParecer,
          encaminhado_em: new Date().toISOString(),
        })
        .eq("id", candidatura.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Candidato encaminhado!");
      setEncaminharOpen(false);
      queryClient.invalidateQueries({ queryKey: ["sec-kanban-candidaturas"] });
    },
  });

  const calcularScore = async () => {
    const vaga = candidatura?.vagas as any;
    if (!candidato?.id || !vaga?.id) {
      toast.error("Candidato ou vaga não encontrados");
      return;
    }
    setIsCalculating(true);
    try {
      const { data, error } = await supabase.functions.invoke("calcular-score-candidato", {
        body: {
          candidato_id: candidato.id,
          vaga_id: vaga.id,
          candidatura_id: candidatura.id,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(`Score calculado: ${data.score_geral}/100`);
      onScoreCalculated?.();
    } catch (err: any) {
      toast.error(err.message || "Erro ao calcular score");
    } finally {
      setIsCalculating(false);
    }
  };

  if (!candidato) return null;

  const initials = (candidato.como_chamar || candidato.nome_completo || "?")
    .split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();

  const scoreColor = (s: number) =>
    s >= 70 ? "bg-accent text-accent-foreground" : s >= 50 ? "bg-secondary text-secondary-foreground" : "bg-destructive text-destructive-foreground";

  const sections = [
    {
      title: "Dados Pessoais", icon: User,
      items: [
        { label: "Nome", value: candidato.nome_completo },
        { label: "Sexo", value: candidato.sexo },
        { label: "Nascimento", value: candidato.data_nascimento },
        { label: "Telefone", value: candidato.telefone },
        { label: "Email", value: candidato.email },
        { label: "Endereço", value: candidato.endereco },
      ],
    },
    {
      title: "Formação", icon: GraduationCap,
      items: [
        { label: "Escolaridade", value: candidato.escolaridade },
        { label: "Cursos técnicos", value: candidato.cursos_tecnicos },
        { label: "Idioma", value: candidato.idioma },
      ],
    },
    {
      title: "Situação Profissional", icon: Briefcase,
      items: [
        { label: "Situação atual", value: candidato.situacao_atual },
        { label: "Área desejada", value: candidato.area_atuacao_desejada },
        { label: "CBO", value: candidato.cbo_codigo ? `${candidato.cbo_codigo} — ${candidato.cbo_titulo ?? ""}` : null },
        { label: "CNH", value: candidato.cnh },
        { label: "PCD", value: candidato.is_pcd ? "Sim" : "Não" },
        { label: "MEI", value: candidato.tem_mei ? "Sim" : "Não" },
        { label: "Quer empreender", value: candidato.quer_empreender ? "Sim" : "Não" },
      ],
    },
    {
      title: "Origem do Cadastro", icon: Sparkles,
      items: [
        { label: "Origem", value: candidato.origem_cadastro },
        { label: "Ação / Mutirão", value: acaoMutirao?.nome },
        { label: "Período", value: acaoMutirao?.data_inicio ? `${acaoMutirao.data_inicio} → ${acaoMutirao.data_fim || "?"}` : null },
      ],
    },
  ];

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14">
              <AvatarImage src={candidato.avatar_url} />
              <AvatarFallback className="bg-secondary text-secondary-foreground font-bold text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <SheetTitle className="text-left">{candidato.nome_completo}</SheetTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline">{candidatura.etapa}</Badge>
                {candidatura.score_ia != null && (
                  <Badge className={scoreColor(candidatura.score_ia)}>Score: {candidatura.score_ia}</Badge>
                )}
              </div>
            </div>
          </div>
        </SheetHeader>

        {/* AI Score Section */}
        <div className="mb-4 rounded-lg border p-4 bg-muted/30">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-sm flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-secondary" /> Análise IA
            </h4>
            <Button
              size="sm"
              variant="outline"
              onClick={calcularScore}
              disabled={isCalculating}
              className="h-7 text-xs"
            >
              {isCalculating ? (
                <><Loader2 className="h-3 w-3 animate-spin mr-1" /> Calculando...</>
              ) : candidatura.score_ia != null ? (
                <><Sparkles className="h-3 w-3 mr-1" /> Recalcular</>
              ) : (
                <><Sparkles className="h-3 w-3 mr-1" /> Calcular score</>
              )}
            </Button>
          </div>

          {scoreDetalhes ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-2xl font-bold">{scoreDetalhes.score_geral}</p>
                  <p className="text-[10px] uppercase text-muted-foreground">Geral</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{scoreDetalhes.score_tecnico}</p>
                  <p className="text-[10px] uppercase text-muted-foreground">Técnico</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{scoreDetalhes.score_comportamental}</p>
                  <p className="text-[10px] uppercase text-muted-foreground">Comportamental</p>
                </div>
              </div>

              <ScoreBar label="Técnico" value={scoreDetalhes.score_tecnico} />
              <ScoreBar label="Comportamental" value={scoreDetalhes.score_comportamental} />

              {scoreDetalhes.pontos_fortes?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                    <ThumbsUp className="h-3 w-3" /> Pontos fortes
                  </p>
                  <div className="space-y-1">
                    {scoreDetalhes.pontos_fortes.map((p: string, i: number) => (
                      <div key={i} className="flex items-start gap-1.5 text-sm">
                        <CheckCircle2 className="h-3.5 w-3.5 text-accent mt-0.5 shrink-0" />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {scoreDetalhes.gaps?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                    <ThumbsDown className="h-3 w-3" /> Gaps identificados
                  </p>
                  <div className="space-y-1">
                    {scoreDetalhes.gaps.map((g: string, i: number) => (
                      <div key={i} className="flex items-start gap-1.5 text-sm">
                        <AlertTriangle className="h-3.5 w-3.5 text-secondary mt-0.5 shrink-0" />
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {scoreDetalhes.justificativa && (
                <div className="rounded bg-muted p-2.5 text-sm text-muted-foreground">
                  {scoreDetalhes.justificativa}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Badge className={scoreDetalhes.recomendar ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}>
                  {scoreDetalhes.recomendar ? "✓ Recomendado" : "✗ Não recomendado"}
                </Badge>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-2">
              Clique em "Calcular score" para analisar a compatibilidade com a vaga.
            </p>
          )}
        </div>

        <Separator className="mb-4" />

        {/* Profile sections */}
        {sections.map((section) => (
          <div key={section.title} className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <section.icon className="h-4 w-4 text-muted-foreground" />
              <h4 className="font-semibold text-sm">{section.title}</h4>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {section.items.map((item) => (
                <div key={item.label}>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-medium">{item.value || "—"}</p>
                </div>
              ))}
            </div>
            <Separator className="mt-3" />
          </div>
        ))}

        {/* Skills */}
        <div className="mb-4">
          <h4 className="font-semibold text-sm mb-2">Skills</h4>
          <div className="flex flex-wrap gap-1.5">
            {candidato.skills?.length ? (
              candidato.skills.map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)
            ) : (
              <span className="text-sm text-muted-foreground">Nenhuma skill</span>
            )}
          </div>
          <Separator className="mt-3" />
        </div>

        {/* Canal preferido */}
        <div className="mb-4">
          <h4 className="font-semibold text-sm mb-1">Canal preferido</h4>
          <Badge variant="outline">{candidato.canal_preferido ?? "—"}</Badge>
          <Separator className="mt-3" />
        </div>

        {/* Parecer */}
        <div className="mb-4">
          <Label className="text-sm font-semibold">Avaliação qualitativa</Label>
          <Textarea
            className="mt-1"
            placeholder="Registre sua avaliação sobre o candidato..."
            defaultValue={candidatura.parecer_secretaria ?? ""}
            onChange={(e) => setParecer(e.target.value)}
          />
          <Button size="sm" className="mt-2" onClick={() => salvarParecer.mutate()} disabled={salvarParecer.isPending}>
            Salvar parecer
          </Button>
        </div>

        <Separator className="my-4" />

        {/* Action buttons */}
        <div className="space-y-2">
          <Dialog open={entrevistaOpen} onOpenChange={setEntrevistaOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full justify-start gap-2">
                <CalendarCheck className="h-4 w-4" /> Agendar entrevista
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Agendar entrevista</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left", !entrevistaDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {entrevistaDate ? format(entrevistaDate, "PPP", { locale: ptBR }) : "Selecione a data"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar mode="single" selected={entrevistaDate} onSelect={setEntrevistaDate} className="p-3 pointer-events-auto" disabled={(date) => date < new Date()} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Horário</Label>
                  <Input type="time" value={entrevistaHora} onChange={(e) => setEntrevistaHora(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Local</Label>
                  <Input placeholder="Ex: Sala 3, Prefeitura de Ipojuca" value={entrevistaLocal} onChange={(e) => setEntrevistaLocal(e.target.value)} />
                </div>
                <Button className="w-full" onClick={() => agendarEntrevista.mutate()} disabled={agendarEntrevista.isPending}>
                  {agendarEntrevista.isPending ? "Agendando..." : "Confirmar agendamento"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={encaminharOpen} onOpenChange={setEncaminharOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full justify-start gap-2">
                <Send className="h-4 w-4" /> Encaminhar para empresa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Encaminhar candidato</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Selecionar vaga</Label>
                  <Select value={encaminharVagaId} onValueChange={setEncaminharVagaId}>
                    <SelectTrigger><SelectValue placeholder="Escolha a vaga" /></SelectTrigger>
                    <SelectContent>
                      {vagasDisponiveis?.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.titulo} — {(v.empresas as any)?.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Parecer de encaminhamento</Label>
                  <Textarea placeholder="Justificativa para o encaminhamento..." value={encaminharParecer} onChange={(e) => setEncaminharParecer(e.target.value)} />
                </div>
                <Button className="w-full" onClick={() => encaminharEmpresa.mutate()} disabled={encaminharEmpresa.isPending}>
                  {encaminharEmpresa.isPending ? "Encaminhando..." : "Confirmar encaminhamento"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="outline" className="w-full justify-start gap-2 opacity-60" disabled>
            <Rocket className="h-4 w-4" /> Criar trilha de desenvolvimento
            <Badge variant="secondary" className="ml-auto text-[10px]">Fase 2</Badge>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
