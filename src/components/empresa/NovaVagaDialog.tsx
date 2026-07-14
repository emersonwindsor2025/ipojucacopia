import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Plus, HelpCircle, X, ArrowLeft, ArrowRight, Check, Sparkles, Loader2, RotateCcw, Sliders, Search, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import {
  ARQUETIPOS,
  DISC_LABELS,
  BIG5_LABELS,
  DISC_TOOLTIPS,
  BIG5_TOOLTIPS,
  calcularPesosComportamentais,
  pesosDoArquetipo,
  type PesosComportamentais,
  type DISCKey,
  type Big5Key,
} from "@/lib/comportamental";

const AREAS = ["Administrativo", "Industrial", "Logística", "Construção Civil", "Tecnologia", "Saúde", "Educação", "Outros"];
const NIVEIS = ["Aprendiz", "Júnior", "Pleno", "Sênior", "Especialista"];
const FAIXAS_SALARIAIS = ["Até R$ 1.500", "R$ 1.500 – R$ 2.500", "R$ 2.500 – R$ 4.000", "R$ 4.000 – R$ 6.000", "R$ 6.000 – R$ 10.000", "Acima de R$ 10.000", "A combinar"];
const ESCOLARIDADES = ["Fundamental incompleto", "Fundamental completo", "Médio incompleto", "Médio completo", "Técnico", "Superior incompleto", "Superior completo", "Pós-graduação"];
const EXPERIENCIAS = ["Sem experiência", "6 meses", "1 ano", "2 anos", "3 anos", "5+ anos"];
const BENEFICIOS_LIST = ["Vale transporte", "Vale refeição", "Plano de saúde", "PLR", "Home office", "Seguro de vida", "Auxílio educação"];

function FieldTip({ tip }: { tip: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <HelpCircle className="inline ml-1 h-3.5 w-3.5 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-[220px] text-xs">{tip}</TooltipContent>
    </Tooltip>
  );
}

function ChipInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [input, setInput] = useState("");
  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !value.includes(trimmed)) onChange([...value, trimmed]);
    setInput("");
  };
  return (
    <div>
      <div className="flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={placeholder}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <Button type="button" variant="outline" size="sm" onClick={add}>+</Button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {value.map((v) => (
            <Badge key={v} variant="secondary" className="gap-1">
              {v} <X className="h-3 w-3 cursor-pointer" onClick={() => onChange(value.filter((x) => x !== v))} />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/** Combobox de CBO com busca server-side em cbos_ref. */
function CBOCombobox({
  codigo, titulo, onChange,
}: { codigo: string; titulo: string; onChange: (codigo: string, titulo: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ codigo: string; titulo: string; familia: string | null }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      const q = query.trim();
      let req = supabase.from("cbos_ref").select("codigo, titulo, familia").order("titulo").limit(30);
      if (q.length >= 2) {
        // match em código (prefix) ou título (ilike)
        if (/^\d+$/.test(q)) req = req.ilike("codigo", `${q}%`);
        else req = req.ilike("titulo", `%${q}%`);
      }
      const { data, error } = await req;
      if (!error && data) setResults(data);
      setLoading(false);
    }, 200);
    return () => clearTimeout(handle);
  }, [query, open]);

  const label = codigo ? `${codigo} — ${titulo}` : "Buscar CBO (código ou título)";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox"
          className="w-full justify-between font-normal">
          <span className={`truncate ${codigo ? "" : "text-muted-foreground"}`}>{label}</span>
          <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Digite código ou cargo..." value={query} onValueChange={setQuery} />
          <CommandList>
            {loading && <div className="py-3 text-center text-xs text-muted-foreground">Buscando...</div>}
            {!loading && results.length === 0 && (
              <CommandEmpty>Nenhum CBO encontrado.</CommandEmpty>
            )}
            <CommandGroup>
              {results.map((c) => (
                <CommandItem key={c.codigo} value={c.codigo}
                  onSelect={() => { onChange(c.codigo, c.titulo); setOpen(false); }}>
                  <Check className={`mr-2 h-4 w-4 ${codigo === c.codigo ? "opacity-100" : "opacity-0"}`} />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm truncate"><strong>{c.codigo}</strong> — {c.titulo}</span>
                    {c.familia && <span className="text-[10px] text-muted-foreground truncate">{c.familia}</span>}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        {codigo && (
          <div className="border-t p-2">
            <Button type="button" variant="ghost" size="sm" className="w-full text-xs"
              onClick={() => { onChange("", ""); setOpen(false); }}>
              <X className="h-3 w-3 mr-1" /> Limpar seleção
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  empresaId?: string;
  /** Callback chamado com o vaga_id recém criado para abrir o dossiê. */
  onVagaCriada?: (vagaId: string) => void;
}

export function NovaVagaDialog({ open, onOpenChange, empresaId, onVagaCriada }: Props) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);

  // Step 1
  const [titulo, setTitulo] = useState("");
  const [cboCodigo, setCboCodigo] = useState("");
  const [cboTitulo, setCboTitulo] = useState("");
  const [area, setArea] = useState("");
  const [nivel, setNivel] = useState("");
  const [modalidade, setModalidade] = useState("presencial");
  const [salarioFaixa, setSalarioFaixa] = useState("");
  const [descricao, setDescricao] = useState("");
  const [qtdVagas, setQtdVagas] = useState("1");

  // Step 2
  const [escolaridadeMin, setEscolaridadeMin] = useState("");
  const [cursos, setCursos] = useState<string[]>([]);
  const [ferramentas, setFerramentas] = useState<string[]>([]);
  const [experienciaMin, setExperienciaMin] = useState("");
  const [cnhNecessaria, setCnhNecessaria] = useState(false);
  const [cnhCategoria, setCnhCategoria] = useState("");
  const [outrosRequisitos, setOutrosRequisitos] = useState("");

  // Step 3 — Behavioral
  const [arquetipo, setArquetipo] = useState("executor");
  const [respTrabalhoEquipe, setRespTrabalhoEquipe] = useState("");
  const [respRitmo, setRespRitmo] = useState("");
  const [respLideranca, setRespLideranca] = useState(false);
  const [respImprevistos, setRespImprevistos] = useState("");
  const [respPublicoExterno, setRespPublicoExterno] = useState(false);
  const [respAtencaoDetalhe, setRespAtencaoDetalhe] = useState("");
  const [beneficios, setBeneficios] = useState<string[]>([]);
  const [mensagemEmpresa, setMensagemEmpresa] = useState("");

  // Editor avançado de pesos (override manual)
  const [pesosOverride, setPesosOverride] = useState<PesosComportamentais | null>(null);
  const [modoAvancado, setModoAvancado] = useState(false);
  const [sugerindoIA, setSugerindoIA] = useState(false);

  const pesosCalculados: PesosComportamentais = pesosOverride ?? calcularPesosComportamentais(arquetipo, {
    trabalhoEquipe: respTrabalhoEquipe, ritmo: respRitmo, lideranca: respLideranca,
    imprevistos: respImprevistos, publicoExterno: respPublicoExterno, atencaoDetalhe: respAtencaoDetalhe,
  });

  const trocarArquetipo = (key: string) => {
    setArquetipo(key);
    setPesosOverride(null); // troca de arquétipo redefine para pesos automáticos
  };

  const ajustarPeso = (campo: keyof PesosComportamentais, valor: number) => {
    const base = pesosOverride ?? pesosCalculados;
    setPesosOverride({ ...base, [campo]: Math.max(1, Math.min(5, valor)) });
  };

  const resetarPesos = () => setPesosOverride(null);

  const aplicarPresetArquetipo = () => setPesosOverride(pesosDoArquetipo(arquetipo));

  const sugerirComIA = async () => {
    if (!titulo) { toast.error("Preencha o título da vaga primeiro"); return; }
    setSugerindoIA(true);
    try {
      const { data, error } = await supabase.functions.invoke("sugerir-perfil-comportamental", {
        body: { titulo, descricao, area, nivel, cbo_codigo: cboCodigo || undefined, cbo_titulo: cboTitulo || undefined },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const p = data?.perfil;
      if (!p) throw new Error("IA não retornou perfil");
      setArquetipo(p.arquetipo);
      setRespTrabalhoEquipe(p.resp_trabalho_equipe || "");
      setRespRitmo(p.resp_ritmo || "");
      setRespLideranca(!!p.resp_lideranca);
      setRespImprevistos(p.resp_imprevistos || "");
      setRespPublicoExterno(!!p.resp_publico_externo);
      setRespAtencaoDetalhe(p.resp_atencao_detalhe || "");
      setPesosOverride({
        peso_d: p.peso_d, peso_i: p.peso_i, peso_s: p.peso_s, peso_c: p.peso_c,
        peso_extroversao: p.peso_extroversao,
        peso_agradabilidade: p.peso_agradabilidade,
        peso_consciencia: p.peso_consciencia,
        peso_neuroticismo: p.peso_neuroticismo,
        peso_abertura: p.peso_abertura,
      });
      toast.success(`Sugestão IA aplicada: ${p.arquetipo}. ${p.justificativa || ""}`);
    } catch (e: any) {
      toast.error(e?.message || "Erro ao consultar IA");
    } finally {
      setSugerindoIA(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setTitulo(""); setCboCodigo(""); setCboTitulo("");
    setArea(""); setNivel(""); setModalidade("presencial");
    setSalarioFaixa(""); setDescricao(""); setQtdVagas("1");
    setEscolaridadeMin(""); setCursos([]); setFerramentas([]);
    setExperienciaMin(""); setCnhNecessaria(false); setCnhCategoria("");
    setOutrosRequisitos(""); setArquetipo("executor");
    setRespTrabalhoEquipe(""); setRespRitmo(""); setRespLideranca(false);
    setRespImprevistos(""); setRespPublicoExterno(false); setRespAtencaoDetalhe("");
    setBeneficios([]); setMensagemEmpresa("");
    setPesosOverride(null); setModoAvancado(false);
  };

  const criarVaga = useMutation({
    mutationFn: async () => {
      if (!empresaId) throw new Error("Empresa não encontrada");
      const perfilTecnico = {
        escolaridade_minima: escolaridadeMin || null,
        cursos, ferramentas,
        experiencia_minima: experienciaMin || null,
        cnh_necessaria: cnhNecessaria,
        cnh_categoria: cnhCategoria || null,
        outros_requisitos: outrosRequisitos || null,
      };
      const perfilComport = { arquetipo };

      const { data: vagaData, error } = await supabase.from("vagas").insert({
        empresa_id: empresaId,
        titulo, area: area || null, nivel: nivel || null, modalidade,
        salario_faixa: salarioFaixa || null, descricao: descricao || null,
        quantidade_vagas: parseInt(qtdVagas) || 1,
        cbo_codigo: cboCodigo || null,
        cbo_titulo: cboTitulo || null,
        cbo_sugerido: false,
        perfil_tecnico: perfilTecnico as any,
        perfil_comportamental: perfilComport as any,
        beneficios: beneficios.length ? beneficios : null,
        mensagem_empresa: mensagemEmpresa || null,
        status: "rascunho",
      }).select("id").single();
      if (error) throw error;

      // Usa override manual/IA se houver; senão calcula a partir do arquétipo + respostas
      const pesos = pesosOverride ?? calcularPesosComportamentais(arquetipo, {
        trabalhoEquipe: respTrabalhoEquipe, ritmo: respRitmo, lideranca: respLideranca,
        imprevistos: respImprevistos, publicoExterno: respPublicoExterno, atencaoDetalhe: respAtencaoDetalhe,
      });

      // Save behavioral profile for vacancy with calculated weights
      await supabase.from("perfil_comportamental_vaga").insert({
        vaga_id: vagaData.id,
        arquetipo,
        resp_trabalho_equipe: respTrabalhoEquipe || null,
        resp_ritmo: respRitmo || null,
        resp_lideranca: respLideranca,
        resp_imprevistos: respImprevistos || null,
        resp_publico_externo: respPublicoExterno,
        resp_atencao_detalhe: respAtencaoDetalhe || null,
        ...pesos,
      });

      // Disparar Motor de Perfilamento IA em background
      supabase.functions.invoke("perfilar-vaga", { body: { vaga_id: vagaData.id } })
        .then(({ error }) => {
          if (error) console.warn("perfilar-vaga falhou:", error);
          else queryClient.invalidateQueries({ queryKey: ["empresa-vagas"] });
        })
        .catch((e) => console.warn("perfilar-vaga erro:", e));
      return vagaData.id as string;
    },
    onSuccess: (vagaId) => {
      toast.success("Vaga em rascunho! Gerando dossiê com IA — revise e publique.");
      queryClient.invalidateQueries({ queryKey: ["empresa-vagas"] });
      onOpenChange(false);
      resetForm();
      if (vagaId) onVagaCriada?.(vagaId);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const canNext = step === 1 ? !!titulo : true;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogTrigger asChild>
        <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
          <Plus className="mr-1 h-4 w-4" /> Nova Vaga
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 1 && "Etapa 1 — A vaga"}
            {step === 2 && "Etapa 2 — Perfil técnico"}
            {step === 3 && "Etapa 3 — Perfil comportamental"}
          </DialogTitle>
        </DialogHeader>

        <Progress value={(step / 3) * 100} className="h-2 mb-4" />

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Título do cargo *<FieldTip tip="Nome da função, ex: Auxiliar Administrativo" /></Label>
              <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex: Auxiliar Administrativo" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                CBO (Classificação Brasileira de Ocupações)
                <FieldTip tip="Selecionar o CBO padroniza a vaga, melhora o matching com candidatos e enriquece a sugestão de perfil comportamental pela IA." />
              </Label>
              <CBOCombobox codigo={cboCodigo} titulo={cboTitulo} onChange={(c, t) => { setCboCodigo(c); setCboTitulo(t); }} />
              {cboCodigo && (
                <p className="text-[11px] text-muted-foreground">
                  ✓ CBO selecionado será usado pela IA para sugerir o perfil comportamental ideal.
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Área<FieldTip tip="Setor principal da vaga" /></Label>
                <Select value={area} onValueChange={setArea}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{AREAS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Nível<FieldTip tip="Nível de experiência esperado" /></Label>
                <Select value={nivel} onValueChange={setNivel}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{NIVEIS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Modalidade</Label>
              <div className="flex gap-3">
                {["presencial", "remoto", "hibrido"].map((m) => (
                  <label key={m} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 cursor-pointer transition-colors ${modalidade === m ? "border-primary bg-primary/5" : "border-input"}`}>
                    <input type="radio" name="modalidade" value={m} checked={modalidade === m} onChange={() => setModalidade(m)} className="sr-only" />
                    <span className="capitalize text-sm">{m === "hibrido" ? "Híbrido" : m.charAt(0).toUpperCase() + m.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Faixa salarial</Label>
                <Select value={salarioFaixa} onValueChange={setSalarioFaixa}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{FAIXAS_SALARIAIS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vagas disponíveis</Label>
                <Input type="number" min="1" value={qtdVagas} onChange={(e) => setQtdVagas(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>O que a pessoa vai fazer no dia a dia</Label>
              <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descreva as atividades..." rows={3} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Escolaridade mínima</Label>
                <Select value={escolaridadeMin} onValueChange={setEscolaridadeMin}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{ESCOLARIDADES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Experiência mínima</Label>
                <Select value={experienciaMin} onValueChange={setExperienciaMin}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{EXPERIENCIAS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cursos ou certificações desejadas</Label>
              <ChipInput value={cursos} onChange={setCursos} placeholder="Ex: NR-35, Excel avançado" />
            </div>
            <div className="space-y-2">
              <Label>Ferramentas e softwares</Label>
              <ChipInput value={ferramentas} onChange={setFerramentas} placeholder="Ex: AutoCAD, SAP" />
            </div>
            <div className="space-y-2">
              <Label>CNH necessária?</Label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={cnhNecessaria} onCheckedChange={(c) => setCnhNecessaria(!!c)} />
                  <span className="text-sm">Sim, é necessária</span>
                </label>
                {cnhNecessaria && (
                  <Select value={cnhCategoria} onValueChange={setCnhCategoria}>
                    <SelectTrigger className="w-24"><SelectValue placeholder="Cat." /></SelectTrigger>
                    <SelectContent>{["A", "B", "C", "D", "E", "AB"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Outros requisitos</Label>
              <Textarea value={outrosRequisitos} onChange={(e) => setOutrosRequisitos(e.target.value)} placeholder="Ex: Disponibilidade para viagens" rows={2} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            {/* Sugestão IA */}
            <div className="flex items-center justify-between rounded-lg border bg-secondary/5 px-3 py-2">
              <div className="text-xs text-muted-foreground">
                <strong className="text-foreground">IA pode sugerir</strong> arquétipo, respostas e pesos
                <br />a partir do título e descrição da vaga.
              </div>
              <Button type="button" size="sm" variant="outline" onClick={sugerirComIA} disabled={sugerindoIA || !titulo}
                className="border-secondary/40 text-secondary hover:bg-secondary/10">
                {sugerindoIA ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                Sugerir com IA
              </Button>
            </div>

            {/* Behavioral archetype selector */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Qual perfil você está buscando?</Label>
              <p className="text-xs text-muted-foreground -mt-1">Escolha o arquétipo que mais se aproxima da função.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ARQUETIPOS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => trocarArquetipo(a.key)}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      arquetipo === a.key ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/30"
                    }`}
                  >
                    <span className="text-2xl">{a.icon}</span>
                    <p className="font-semibold text-sm mt-1">{a.label}</p>
                    <p className="text-xs text-muted-foreground">{a.desc}</p>
                    {a.exemplo && (
                      <p className="text-[10px] text-muted-foreground/80 mt-1 italic">Ex: {a.exemplo}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Situational questions */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">Como é o trabalho do dia a dia?</Label>

              <div className="space-y-2">
                <Label className="text-sm">O trabalho é mais individual ou em equipe?</Label>
                <RadioGroup value={respTrabalhoEquipe} onValueChange={setRespTrabalhoEquipe}>
                  {[{ v: "individual", l: "Individual" }, { v: "equipe", l: "Em equipe" }, { v: "ambos", l: "Ambos" }].map((o) => (
                    <div key={o.v} className="flex items-center space-x-2">
                      <RadioGroupItem value={o.v} id={`te-${o.v}`} />
                      <label htmlFor={`te-${o.v}`} className="text-sm cursor-pointer">{o.l}</label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Qual o ritmo de trabalho?</Label>
                <RadioGroup value={respRitmo} onValueChange={setRespRitmo}>
                  {[{ v: "acelerado", l: "Acelerado" }, { v: "metodico", l: "Metódico" }, { v: "variado", l: "Variado" }].map((o) => (
                    <div key={o.v} className="flex items-center space-x-2">
                      <RadioGroupItem value={o.v} id={`rt-${o.v}`} />
                      <label htmlFor={`rt-${o.v}`} className="text-sm cursor-pointer">{o.l}</label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div className="flex items-center gap-3">
                <Checkbox checked={respLideranca} onCheckedChange={(c) => setRespLideranca(!!c)} id="lid" />
                <label htmlFor="lid" className="text-sm cursor-pointer">A função envolve liderança de pessoas</label>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Imprevistos acontecem com que frequência?</Label>
                <RadioGroup value={respImprevistos} onValueChange={setRespImprevistos}>
                  {[{ v: "frequente", l: "Frequentemente" }, { v: "raro", l: "Raramente" }, { v: "nunca", l: "Quase nunca" }].map((o) => (
                    <div key={o.v} className="flex items-center space-x-2">
                      <RadioGroupItem value={o.v} id={`imp-${o.v}`} />
                      <label htmlFor={`imp-${o.v}`} className="text-sm cursor-pointer">{o.l}</label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div className="flex items-center gap-3">
                <Checkbox checked={respPublicoExterno} onCheckedChange={(c) => setRespPublicoExterno(!!c)} id="pub" />
                <label htmlFor="pub" className="text-sm cursor-pointer">A função envolve contato com público externo</label>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Nível de atenção a detalhes exigido:</Label>
                <RadioGroup value={respAtencaoDetalhe} onValueChange={setRespAtencaoDetalhe}>
                  {[{ v: "alta", l: "Alta" }, { v: "media", l: "Média" }, { v: "baixa", l: "Baixa" }].map((o) => (
                    <div key={o.v} className="flex items-center space-x-2">
                      <RadioGroupItem value={o.v} id={`ad-${o.v}`} />
                      <label htmlFor={`ad-${o.v}`} className="text-sm cursor-pointer">{o.l}</label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>

            {/* Benefits */}
            <div className="space-y-2">
              <Label>Benefícios oferecidos</Label>
              <div className="flex flex-wrap gap-2">
                {BENEFICIOS_LIST.map((b) => (
                  <Badge key={b} variant={beneficios.includes(b) ? "default" : "outline"} className="cursor-pointer transition-colors"
                    onClick={() => setBeneficios(beneficios.includes(b) ? beneficios.filter((x) => x !== b) : [...beneficios, b])}>
                    {b}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Profile preview */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">📊 Perfil ideal {pesosOverride ? "(ajustado)" : "(automático)"}</Label>
                <div className="flex gap-1">
                  {pesosOverride && (
                    <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={resetarPesos}>
                      <RotateCcw className="h-3 w-3 mr-1" /> Auto
                    </Button>
                  )}
                  <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs"
                    onClick={() => setModoAvancado((v) => !v)}>
                    <Sliders className="h-3 w-3 mr-1" /> {modoAvancado ? "Ocultar" : "Avançado"}
                  </Button>
                </div>
              </div>

              {!modoAvancado ? (
                <>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">DISC</p>
                    {(["d", "i", "s", "c"] as DISCKey[]).map((k) => {
                      const val = pesosCalculados[`peso_${k}` as keyof PesosComportamentais];
                      return (
                        <div key={k} className="flex items-center gap-2">
                          <span className="text-xs w-24 text-muted-foreground">{DISC_LABELS[k]}</span>
                          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(val / 5) * 100}%` }} />
                          </div>
                          <span className="text-xs font-medium w-4 text-right">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">Big Five</p>
                    {(Object.keys(BIG5_LABELS) as Big5Key[]).map((key) => {
                      const val = pesosCalculados[key];
                      return (
                        <div key={key} className="flex items-center gap-2">
                          <span className="text-xs w-24 text-muted-foreground">{BIG5_LABELS[key]}</span>
                          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-secondary transition-all" style={{ width: `${(val / 5) * 100}%` }} />
                          </div>
                          <span className="text-xs font-medium w-4 text-right">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Ajuste manual (1 = irrelevante, 5 = crítico)</p>
                    <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={aplicarPresetArquetipo}>
                      Preset do arquétipo
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-primary">DISC</p>
                    {(["d", "i", "s", "c"] as DISCKey[]).map((k) => {
                      const campo = `peso_${k}` as keyof PesosComportamentais;
                      const val = pesosCalculados[campo];
                      return (
                        <div key={k} className="grid grid-cols-[110px_1fr_28px] items-center gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-xs cursor-help inline-flex items-center">
                                {DISC_LABELS[k]} <HelpCircle className="h-3 w-3 ml-1 text-muted-foreground" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[220px] text-xs">{DISC_TOOLTIPS[k]}</TooltipContent>
                          </Tooltip>
                          <Slider min={1} max={5} step={1} value={[val]} onValueChange={([v]) => ajustarPeso(campo, v)} />
                          <span className="text-xs font-semibold text-right">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-secondary">Big Five</p>
                    {(Object.keys(BIG5_LABELS) as Big5Key[]).map((key) => {
                      const val = pesosCalculados[key];
                      return (
                        <div key={key} className="grid grid-cols-[110px_1fr_28px] items-center gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-xs cursor-help inline-flex items-center">
                                {BIG5_LABELS[key]} <HelpCircle className="h-3 w-3 ml-1 text-muted-foreground" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[220px] text-xs">{BIG5_TOOLTIPS[key]}</TooltipContent>
                          </Tooltip>
                          <Slider min={1} max={5} step={1} value={[val]} onValueChange={([v]) => ajustarPeso(key, v)} />
                          <span className="text-xs font-semibold text-right">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Mensagem para o candidato</Label>
              <Textarea value={mensagemEmpresa} onChange={(e) => setMensagemEmpresa(e.target.value)}
                placeholder="Ex: Venha fazer parte do nosso time!" rows={3} />
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-2">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
            </Button>
          ) : <div />}
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canNext}>
              Próximo <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={() => criarVaga.mutate()} disabled={criarVaga.isPending || !titulo}>
              <Check className="mr-1 h-4 w-4" />
              {criarVaga.isPending ? "Criando..." : "Publicar vaga"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
