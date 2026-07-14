import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ArrowLeft, ArrowRight, Check, HelpCircle, X, Building2, MapPin, User,
  BarChart3, Lightbulb, Leaf, Handshake, Briefcase
} from "lucide-react";
import { toast } from "sonner";

const FAIXAS_FATURAMENTO = [
  "Até R$ 81 mil/ano (MEI)",
  "R$ 81 mil – R$ 360 mil",
  "R$ 360 mil – R$ 4,8 mi",
  "R$ 4,8 mi – R$ 50 mi",
  "R$ 50 mi – R$ 300 mi",
  "Acima de R$ 300 mi",
];

const MERCADOS = ["Local (Ipojuca)", "Estadual (PE)", "Nacional", "Exportação"];

const DIFICULDADES_OPTIONS = [
  "Burocracia e licenciamento",
  "Carga tributária",
  "Mão de obra qualificada",
  "Acesso a crédito",
  "Infraestrutura",
  "Insegurança jurídica",
  "Logística e transporte",
  "Conectividade/Internet",
  "Concorrência desleal",
  "Falta de apoio público",
];

const CANAIS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "E-mail" },
  { value: "presencial", label: "Presencial" },
  { value: "app", label: "Aplicativo" },
];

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

function ChipSelect({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const selected = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(selected ? value.filter((v) => v !== opt) : [...value, opt])}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              selected ? "border-primary bg-primary/10 text-primary font-medium" : "border-input hover:border-primary/30"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

const STEPS = [
  { icon: Building2, label: "Empresa", key: "empresa" },
  { icon: MapPin, label: "Localização", key: "localizacao" },
  { icon: User, label: "Responsável", key: "responsavel" },
  { icon: Briefcase, label: "Pessoas", key: "pessoas" },
  { icon: BarChart3, label: "Econômico", key: "economico" },
  { icon: Lightbulb, label: "Inovação", key: "inovacao" },
  { icon: Leaf, label: "ESG", key: "esg" },
  { icon: Handshake, label: "Relacionamento", key: "relacionamento" },
];

export function CadastroEmpresaForm() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  // Step 0: Empresa
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [setor, setSetor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [porte, setPorte] = useState("");
  const [naturezaJuridica, setNaturezaJuridica] = useState("");
  const [regimeTributario, setRegimeTributario] = useState("");

  // Step 1: Localização
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [distrito, setDistrito] = useState("");
  const [cep, setCep] = useState("");

  // Step 2: Responsável
  const [respNome, setRespNome] = useState("");
  const [respCargo, setRespCargo] = useState("");
  const [respTelefone, setRespTelefone] = useState("");
  const [respEmail, setRespEmail] = useState("");

  // Step 3: Pessoas
  const [totalFunc, setTotalFunc] = useState("");
  const [funcIpojuca, setFuncIpojuca] = useState("");
  const [vagasAbertas, setVagasAbertas] = useState("");
  const [empregaPcd, setEmpregaPcd] = useState(false);
  const [qtdPcd, setQtdPcd] = useState("");
  const [pctMulheres, setPctMulheres] = useState("");
  const [faixaSalarial, setFaixaSalarial] = useState("");

  // Step 4: Econômico
  const [faturamento, setFaturamento] = useState("");
  const [mercados, setMercados] = useState<string[]>([]);
  const [pctFornLocal, setPctFornLocal] = useState("");
  const [temCredito, setTemCredito] = useState(false);
  const [dificuldadeCredito, setDificuldadeCredito] = useState("");
  const [investPrevisto, setInvestPrevisto] = useState(false);
  const [exporta, setExporta] = useState(false);
  const [produtosExportados, setProdutosExportados] = useState("");
  const [mercadosDestino, setMercadosDestino] = useState("");

  // Step 5: Inovação
  const [nivelDigital, setNivelDigital] = useState("1");
  const [usaEcommerce, setUsaEcommerce] = useState(false);
  const [investePd, setInvestePd] = useState(false);
  const [temPi, setTemPi] = useState(false);
  const [interesseAcademia, setInteresseAcademia] = useState(false);

  // Step 6: ESG
  const [temLicenca, setTemLicenca] = useState(false);
  const [geraResiduos, setGeraResiduos] = useState(false);
  const [descarteAdequado, setDescarteAdequado] = useState(false);
  const [usaRenovavel, setUsaRenovavel] = useState(false);
  const [realizaAcoesSociais, setRealizaAcoesSociais] = useState(false);
  const [descAcoesSociais, setDescAcoesSociais] = useState("");

  // Step 7: Relacionamento
  const [dificuldades, setDificuldades] = useState<string[]>([]);
  const [participouProgramas, setParticipouProgramas] = useState(false);
  const [interesseApl, setInteresseApl] = useState(false);
  const [setorApl, setSetorApl] = useState("");
  const [canalPreferido, setCanalPreferido] = useState("whatsapp");
  const [npsScore, setNpsScore] = useState("");
  const [npsComentario, setNpsComentario] = useState("");

  // Lookups
  const { data: portes } = useQuery({
    queryKey: ["lookup-portes"],
    queryFn: async () => {
      const { data } = await supabase.from("portes").select("*");
      return data ?? [];
    },
  });
  const { data: naturezas } = useQuery({
    queryKey: ["lookup-naturezas"],
    queryFn: async () => {
      const { data } = await supabase.from("naturezas_juridicas").select("*");
      return data ?? [];
    },
  });
  const { data: distritosLookup } = useQuery({
    queryKey: ["lookup-distritos"],
    queryFn: async () => {
      const { data } = await supabase.from("distritos").select("*");
      return data ?? [];
    },
  });
  const { data: regimes } = useQuery({
    queryKey: ["lookup-regimes"],
    queryFn: async () => {
      const { data } = await supabase.from("regimes_tributarios").select("*");
      return data ?? [];
    },
  });

  const salvar = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Não autenticado");

      // 1. Create empresa
      const { data: empresa, error: empErr } = await supabase.from("empresas").insert({
        user_id: user.id,
        nome,
        cnpj: cnpj || null,
        setor: setor || null,
        descricao: descricao || null,
        porte: porte || null,
        natureza_juridica: naturezaJuridica || null,
        regime_tributario: regimeTributario || null,
      } as any).select("id").single();
      if (empErr) throw empErr;
      const eid = empresa.id;

      // 2. Module inserts in parallel
      const promises: any[] = [];

      if (endereco || bairro || distrito || cep) {
        promises.push(supabase.from("empresa_localizacao").insert({
          empresa_id: eid, endereco: endereco || null, bairro: bairro || null,
          distrito: distrito || null, cep: cep || null,
        } as any).select());
      }

      if (respNome) {
        promises.push(supabase.from("empresa_responsavel").insert({
          empresa_id: eid, nome: respNome, cargo: respCargo || null,
          telefone: respTelefone || null, email: respEmail || null,
        } as any).select());
      }

      promises.push(supabase.from("empresa_pessoas").insert({
        empresa_id: eid,
        total_funcionarios: parseInt(totalFunc) || 0,
        funcionarios_ipojuca: parseInt(funcIpojuca) || 0,
        vagas_abertas: parseInt(vagasAbertas) || 0,
        emprega_pcd: empregaPcd,
        qtd_pcd: parseInt(qtdPcd) || 0,
        pct_mulheres_lideranca: parseFloat(pctMulheres) || 0,
        faixa_salarial_predominante: faixaSalarial || null,
      } as any).select());

      promises.push(supabase.from("empresa_economico").insert({
        empresa_id: eid,
        faturamento_faixa: faturamento || null,
        mercado_atendido: mercados.length ? mercados : null,
        pct_fornecedores_locais: parseFloat(pctFornLocal) || 0,
        tem_acesso_credito: temCredito,
        dificuldade_credito: dificuldadeCredito || null,
        investimento_previsto: investPrevisto,
        exporta,
        produtos_exportados: produtosExportados ? produtosExportados.split(",").map((s) => s.trim()) : null,
        mercados_destino: mercadosDestino ? mercadosDestino.split(",").map((s) => s.trim()) : null,
      } as any).select());

      promises.push(supabase.from("empresa_inovacao").insert({
        empresa_id: eid,
        nivel_digitalizacao: parseInt(nivelDigital) || 1,
        usa_ecommerce: usaEcommerce,
        investe_pd: investePd,
        tem_pi: temPi,
        interesse_parceria_academica: interesseAcademia,
      } as any).select());

      promises.push(supabase.from("empresa_esg").insert({
        empresa_id: eid,
        tem_licenca_ambiental: temLicenca,
        gera_residuos: geraResiduos,
        descarte_adequado: descarteAdequado,
        usa_energia_renovavel: usaRenovavel,
        realiza_acoes_sociais: realizaAcoesSociais,
        descricao_acoes_sociais: descAcoesSociais || null,
      } as any).select());

      promises.push(supabase.from("empresa_relacionamento").insert({
        empresa_id: eid,
        principais_dificuldades: dificuldades.length ? dificuldades : null,
        participou_programas_anteriores: participouProgramas,
        interesse_apl: interesseApl,
        setor_apl: setorApl || null,
        canal_preferido: canalPreferido,
        nps_score: parseInt(npsScore) || null,
        nps_comentario: npsComentario || null,
      } as any).select());

      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success("Empresa cadastrada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["minha-empresa"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const canNext = step === 0 ? !!nome : true;
  const isLast = step === STEPS.length - 1;

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Cadastro da Empresa
        </CardTitle>
        <CardDescription>
          Preencha as informações para completar o perfil da sua empresa
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Step indicators */}
        <div className="mb-6 flex gap-1 overflow-x-auto pb-2">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => i <= step && setStep(i)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  i === step
                    ? "bg-primary text-primary-foreground"
                    : i < step
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        <Progress value={((step + 1) / STEPS.length) * 100} className="h-2 mb-6" />

        {/* Step 0: Empresa */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da empresa *</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Razão social ou nome fantasia" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>CNPJ</Label>
                <Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" />
              </div>
              <div className="space-y-2">
                <Label>Setor de atuação</Label>
                <Input value={setor} onChange={(e) => setSetor(e.target.value)} placeholder="Ex: Turismo, Indústria" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Porte</Label>
                <Select value={porte} onValueChange={setPorte}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {(portes ?? []).map((p: any) => (
                      <SelectItem key={p.codigo} value={p.codigo}>{p.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Nat. jurídica</Label>
                <Select value={naturezaJuridica} onValueChange={setNaturezaJuridica}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {(naturezas ?? []).map((n: any) => (
                      <SelectItem key={n.codigo} value={n.codigo}>{n.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Regime tributário</Label>
                <Select value={regimeTributario} onValueChange={setRegimeTributario}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {(regimes ?? []).map((r: any) => (
                      <SelectItem key={r.codigo} value={r.codigo}>{r.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Descrição da empresa</Label>
              <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Breve descrição das atividades..." rows={3} />
            </div>
          </div>
        )}

        {/* Step 1: Localização */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Endereço completo</Label>
              <Input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, complemento" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Bairro</Label>
                <Input value={bairro} onChange={(e) => setBairro(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Distrito</Label>
                <Select value={distrito} onValueChange={setDistrito}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {(distritosLookup ?? []).map((d: any) => (
                      <SelectItem key={d.nome} value={d.nome}>{d.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>CEP</Label>
                <Input value={cep} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Responsável */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Nome do responsável</Label>
                <Input value={respNome} onChange={(e) => setRespNome(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Cargo</Label>
                <Input value={respCargo} onChange={(e) => setRespCargo(e.target.value)} placeholder="Ex: Proprietário, Gerente" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input value={respTelefone} onChange={(e) => setRespTelefone(e.target.value)} placeholder="(81) 99999-0000" />
              </div>
              <div className="space-y-2">
                <Label>E-mail</Label>
                <Input type="email" value={respEmail} onChange={(e) => setRespEmail(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Pessoas */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Total de funcionários</Label>
                <Input type="number" min="0" value={totalFunc} onChange={(e) => setTotalFunc(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>De Ipojuca<FieldTip tip="Quantos moram em Ipojuca?" /></Label>
                <Input type="number" min="0" value={funcIpojuca} onChange={(e) => setFuncIpojuca(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Vagas abertas</Label>
                <Input type="number" min="0" value={vagasAbertas} onChange={(e) => setVagasAbertas(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>% mulheres em liderança</Label>
                <Input type="number" min="0" max="100" value={pctMulheres} onChange={(e) => setPctMulheres(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Faixa salarial predominante</Label>
                <Input value={faixaSalarial} onChange={(e) => setFaixaSalarial(e.target.value)} placeholder="Ex: R$ 1.500 – R$ 2.500" />
              </div>
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={empregaPcd} onCheckedChange={(c) => setEmpregaPcd(!!c)} />
                <span className="text-sm">Emprega PCD</span>
              </label>
              {empregaPcd && (
                <div className="space-y-1">
                  <Label className="text-xs">Quantos?</Label>
                  <Input type="number" min="0" className="w-20" value={qtdPcd} onChange={(e) => setQtdPcd(e.target.value)} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Econômico */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Faixa de faturamento anual</Label>
              <Select value={faturamento} onValueChange={setFaturamento}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {FAIXAS_FATURAMENTO.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Mercados atendidos</Label>
              <ChipSelect options={MERCADOS} value={mercados} onChange={setMercados} />
            </div>
            <div className="space-y-2">
              <Label>% fornecedores locais (Ipojuca)<FieldTip tip="Percentual de compras feitas de fornecedores de Ipojuca" /></Label>
              <Input type="number" min="0" max="100" value={pctFornLocal} onChange={(e) => setPctFornLocal(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={temCredito} onCheckedChange={(c) => setTemCredito(!!c)} />
                <span className="text-sm">Tem acesso a crédito</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={investPrevisto} onCheckedChange={(c) => setInvestPrevisto(!!c)} />
                <span className="text-sm">Investimento previsto</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={exporta} onCheckedChange={(c) => setExporta(!!c)} />
                <span className="text-sm">Exporta</span>
              </label>
            </div>
            {!temCredito && (
              <div className="space-y-2">
                <Label>Principal dificuldade com crédito</Label>
                <Input value={dificuldadeCredito} onChange={(e) => setDificuldadeCredito(e.target.value)} placeholder="Ex: Falta de garantia, juros altos" />
              </div>
            )}
            {exporta && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Produtos exportados</Label>
                  <Input value={produtosExportados} onChange={(e) => setProdutosExportados(e.target.value)} placeholder="Separados por vírgula" />
                </div>
                <div className="space-y-2">
                  <Label>Mercados destino</Label>
                  <Input value={mercadosDestino} onChange={(e) => setMercadosDestino(e.target.value)} placeholder="Ex: EUA, Europa" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Inovação */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nível de digitalização (1–5)<FieldTip tip="1=Nenhum, 2=Básico, 3=Intermediário, 4=Avançado, 5=Líder digital" /></Label>
              <RadioGroup value={nivelDigital} onValueChange={setNivelDigital} className="flex gap-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="flex items-center gap-1.5">
                    <RadioGroupItem value={String(n)} id={`dig-${n}`} />
                    <label htmlFor={`dig-${n}`} className="text-sm cursor-pointer">{n}</label>
                  </div>
                ))}
              </RadioGroup>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={usaEcommerce} onCheckedChange={(c) => setUsaEcommerce(!!c)} />
                <span className="text-sm">Usa e-commerce</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={investePd} onCheckedChange={(c) => setInvestePd(!!c)} />
                <span className="text-sm">Investe em P&D</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={temPi} onCheckedChange={(c) => setTemPi(!!c)} />
                <span className="text-sm">Tem PI registrada</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={interesseAcademia} onCheckedChange={(c) => setInteresseAcademia(!!c)} />
                <span className="text-sm">Interesse em parceria acadêmica</span>
              </label>
            </div>
          </div>
        )}

        {/* Step 6: ESG */}
        {step === 6 && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={temLicenca} onCheckedChange={(c) => setTemLicenca(!!c)} />
                <span className="text-sm">Tem licença ambiental</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={geraResiduos} onCheckedChange={(c) => setGeraResiduos(!!c)} />
                <span className="text-sm">Gera resíduos</span>
              </label>
              {geraResiduos && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={descarteAdequado} onCheckedChange={(c) => setDescarteAdequado(!!c)} />
                  <span className="text-sm">Descarte adequado</span>
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={usaRenovavel} onCheckedChange={(c) => setUsaRenovavel(!!c)} />
                <span className="text-sm">Usa energia renovável</span>
              </label>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox checked={realizaAcoesSociais} onCheckedChange={(c) => setRealizaAcoesSociais(!!c)} />
              <span className="text-sm">Realiza ações sociais</span>
            </label>
            {realizaAcoesSociais && (
              <div className="space-y-2">
                <Label>Descreva as ações sociais</Label>
                <Textarea value={descAcoesSociais} onChange={(e) => setDescAcoesSociais(e.target.value)} rows={2} />
              </div>
            )}
          </div>
        )}

        {/* Step 7: Relacionamento */}
        {step === 7 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Principais dificuldades do negócio</Label>
              <ChipSelect options={DIFICULDADES_OPTIONS} value={dificuldades} onChange={setDificuldades} />
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={participouProgramas} onCheckedChange={(c) => setParticipouProgramas(!!c)} />
                <span className="text-sm">Participou de programas públicos</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={interesseApl} onCheckedChange={(c) => setInteresseApl(!!c)} />
                <span className="text-sm">Interesse em APL</span>
              </label>
            </div>
            {interesseApl && (
              <div className="space-y-2">
                <Label>Setor do APL</Label>
                <Input value={setorApl} onChange={(e) => setSetorApl(e.target.value)} placeholder="Ex: Turismo, Gastronomia" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Canal de comunicação preferido</Label>
              <div className="flex gap-3">
                {CANAIS.map((c) => (
                  <label key={c.value} className={`flex items-center gap-2 rounded-lg border px-4 py-2 cursor-pointer text-sm transition-colors ${
                    canalPreferido === c.value ? "border-primary bg-primary/5" : "border-input"
                  }`}>
                    <input type="radio" name="canal" value={c.value} checked={canalPreferido === c.value}
                      onChange={() => setCanalPreferido(c.value)} className="sr-only" />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>NPS (0–10)<FieldTip tip="Qual a chance de recomendar Ipojuca para investir?" /></Label>
                <Input type="number" min="0" max="10" value={npsScore} onChange={(e) => setNpsScore(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Comentário (opcional)</Label>
                <Input value={npsComentario} onChange={(e) => setNpsComentario(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-6 flex justify-between">
          <Button variant="outline" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Anterior
          </Button>
          {isLast ? (
            <Button onClick={() => salvar.mutate()} disabled={!canNext || salvar.isPending}>
              {salvar.isPending ? "Salvando..." : <><Check className="mr-1 h-4 w-4" /> Finalizar cadastro</>}
            </Button>
          ) : (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              Próximo <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
