import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateBRInput } from "@/components/ui/date-br-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { CBOsMultiSelect } from "@/components/CBOsMultiSelect";
import { syncCandidatoCbos, type CandidatoCbo } from "@/lib/candidatoCbos";
import { ErrorBoundary } from "@/components/ErrorBoundary";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

const ESCOLARIDADES = [
  "fundamental_incompleto", "fundamental_completo",
  "medio_incompleto", "medio_completo",
  "tecnico", "superior_incompleto", "superior_completo", "pos_graduacao",
];

const SITUACOES = ["desempregado", "empregado", "autonomo", "estudante", "aposentado"];

const ORIGENS = [
  { v: "atendimento", l: "Atendimento presencial" },
  { v: "mutirao", l: "Mutirão / Ação" },
  { v: "whatsapp", l: "WhatsApp" },
  { v: "telefone", l: "Telefone" },
  { v: "indicacao", l: "Indicação" },
  { v: "outro", l: "Outro" },
];

export function CadastrarCandidatoDialog({ open, onOpenChange }: Props) {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [acoes, setAcoes] = useState<{ id: string; nome: string }[]>([]);
  const [cbos, setCbos] = useState<CandidatoCbo[]>([]);
  const [form, setForm] = useState({
    nome_completo: "",
    como_chamar: "",
    email: "",
    telefone: "",
    telefone_secundario: "",
    cpf: "",
    data_nascimento: "",
    sexo: "",
    endereco: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
    cep: "",
    escolaridade: "",
    area_atuacao_desejada: "",
    cbo_codigo: "",
    cbo_titulo: "",
    experiencia_profissional: "",
    cursos_tecnicos: "",
    situacao_atual: "",
    cnh: "",
    is_pcd: false,
    canal_preferido: "whatsapp" as "whatsapp" | "sms" | "email",
    origem_cadastro: "atendimento",
    acao_mutirao_id: "",
  });

  useEffect(() => {
    if (!open) return;
    supabase.from("acoes_mutirao").select("id,nome").eq("status", "ativo").order("data_inicio", { ascending: false })
      .then(({ data }) => setAcoes((data as any) || []));
  }, [open]);

  const update = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const reset = () =>
    setForm({
      nome_completo: "", como_chamar: "", email: "", telefone: "", telefone_secundario: "", cpf: "", data_nascimento: "",
      sexo: "", endereco: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", cep: "",
      escolaridade: "", area_atuacao_desejada: "",
      cbo_codigo: "", cbo_titulo: "",
      experiencia_profissional: "", cursos_tecnicos: "", situacao_atual: "",
      cnh: "", is_pcd: false, canal_preferido: "whatsapp",
      origem_cadastro: "atendimento", acao_mutirao_id: "",
    });

  const resetTudo = () => { reset(); setCbos([]); };

  const handleSubmit = async () => {
    if (form.nome_completo.trim().length < 2) {
      toast.error("Informe o nome completo");
      return;
    }
    if (form.telefone.replace(/\D/g, "").length < 8) {
      toast.error("Informe um telefone válido");
      return;
    }
    const cpfDigits = form.cpf.replace(/\D/g, "");
    if (cpfDigits.length !== 11) {
      toast.error("CPF é obrigatório e deve ter 11 dígitos");
      return;
    }
    setLoading(true);
    try {
      const principal = cbos[0];
      const { data, error } = await supabase.functions.invoke("cadastrar-candidato-secretaria", {
        body: {
          ...form,
          cbo_codigo: principal?.codigo || form.cbo_codigo || null,
          cbo_titulo: principal?.titulo || form.cbo_titulo || null,
          acao_mutirao_id: form.origem_cadastro === "mutirao" ? form.acao_mutirao_id || null : null,
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const novoId = (data as any)?.candidato_id;
      if (novoId && cbos.length) {
        try { await syncCandidatoCbos(novoId, cbos); }
        catch (e: any) { toast.warning(`Candidato cadastrado, mas os CBOs adicionais falharam: ${e?.message || e}`); }
      }
      const acaoNome = form.origem_cadastro === "mutirao" && form.acao_mutirao_id
        ? acoes.find((a) => a.id === form.acao_mutirao_id)?.nome
        : null;
      const origemLabel = ORIGENS.find((o) => o.v === form.origem_cadastro)?.l || form.origem_cadastro;
      toast.success(
        `Candidato cadastrado · Origem: ${origemLabel}${acaoNome ? ` — ${acaoNome}` : ""}`
      );
      qc.invalidateQueries({ queryKey: ["sec-candidatos-panel"] });
      resetTudo();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message || "Falha ao cadastrar candidato");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!loading) onOpenChange(o); }}>
      <DialogContent className="max-w-5xl w-[90vw] max-h-[92vh] overflow-y-auto">
        <ErrorBoundary fallbackTitle="Erro no cadastro de candidato">
        <DialogHeader>
          <DialogTitle>Cadastrar candidato</DialogTitle>
          <DialogDescription>
            Cadastro feito pela equipe da Secretaria. O candidato poderá ativar a conta depois pelo telefone informado.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo *">
              <Input value={form.nome_completo} onChange={(e) => update("nome_completo", e.target.value)} maxLength={150} />
            </Field>
            <Field label="Como chamar">
              <Input value={form.como_chamar} onChange={(e) => update("como_chamar", e.target.value)} maxLength={80} />
            </Field>
            <Field label="Telefone *">
              <Input value={form.telefone} onChange={(e) => update("telefone", e.target.value)} placeholder="(00) 00000-0000" />
            </Field>
            <Field label="Telefone secundário (opcional)">
              <Input value={form.telefone_secundario} onChange={(e) => update("telefone_secundario", e.target.value)} placeholder="(00) 00000-0000" />
            </Field>
            <Field label="CPF *">
              <Input
                value={form.cpf}
                onChange={(e) => update("cpf", e.target.value.replace(/\D/g, "").slice(0, 11))}
                placeholder="Somente números"
                inputMode="numeric"
                maxLength={11}
              />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} maxLength={255} />
            </Field>
            <Field label="Data de nascimento">
              <DateBRInput value={form.data_nascimento} onChange={(v) => update("data_nascimento", v)} />
            </Field>
            <Field label="Sexo">
              <Select value={form.sexo} onValueChange={(v) => update("sexo", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="masculino">Masculino</SelectItem>
                  <SelectItem value="feminino">Feminino</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                  <SelectItem value="nao_informar">Prefiro não informar</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-6">
            <div className="sm:col-span-2">
              <Field label="CEP">
                <Input
                  value={form.cep}
                  onChange={(e) => update("cep", e.target.value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="00000000"
                  inputMode="numeric"
                  maxLength={8}
                />
              </Field>
            </div>
            <div className="sm:col-span-3">
              <Field label="Endereço (rua / avenida)">
                <Input value={form.endereco} onChange={(e) => update("endereco", e.target.value)} maxLength={300} placeholder="Rua, avenida..." />
              </Field>
            </div>
            <div className="sm:col-span-1">
              <Field label="Número">
                <Input value={form.numero} onChange={(e) => update("numero", e.target.value)} maxLength={20} placeholder="Nº" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Complemento">
                <Input value={form.complemento} onChange={(e) => update("complemento", e.target.value)} maxLength={120} placeholder="Apto, bloco, referência" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Bairro">
                <Input value={form.bairro} onChange={(e) => update("bairro", e.target.value)} maxLength={120} />
              </Field>
            </div>
            <div className="sm:col-span-1">
              <Field label="UF">
                <Input value={form.estado} onChange={(e) => update("estado", e.target.value.toUpperCase().slice(0, 2))} maxLength={2} placeholder="PE" />
              </Field>
            </div>
            <div className="sm:col-span-6">
              <Field label="Cidade">
                <Input value={form.cidade} onChange={(e) => update("cidade", e.target.value)} maxLength={120} />
              </Field>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Escolaridade">
              <Select value={form.escolaridade} onValueChange={(v) => update("escolaridade", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {ESCOLARIDADES.map((e) => (
                    <SelectItem key={e} value={e}>{e.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Situação atual">
              <Select value={form.situacao_atual} onValueChange={(v) => update("situacao_atual", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {SITUACOES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Profissões desejadas (CBO — até 3)">
              <CBOsMultiSelect
                value={cbos}
                onChange={(v) => {
                  setCbos(v);
                  const principal = v[0];
                  update("cbo_codigo", principal?.codigo || "");
                  update("cbo_titulo", principal?.titulo || "");
                  if (principal?.titulo && !form.area_atuacao_desejada) {
                    update("area_atuacao_desejada", principal.titulo);
                  }
                }}
              />
            </Field>
            <Field label="CNH">
              <Select value={form.cnh} onValueChange={(v) => update("cnh", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nao">Não tem</SelectItem>
                  <SelectItem value="ACC">ACC — Ciclomotores (até 50cc)</SelectItem>
                  <SelectItem value="A">A — Moto, motoneta, triciclo</SelectItem>
                  <SelectItem value="B">B — Carro de passeio, SUV, van pequena (até 3.500 kg)</SelectItem>
                  <SelectItem value="C">C — Caminhão (acima de 3.500 kg)</SelectItem>
                  <SelectItem value="D">D — Ônibus, micro-ônibus, van escolar (+8 lugares)</SelectItem>
                  <SelectItem value="E">E — Carreta, bitrem, caminhão com reboque pesado</SelectItem>
                  <SelectItem value="AB">AB — Moto + carro</SelectItem>
                  <SelectItem value="AC">AC — Moto + caminhão</SelectItem>
                  <SelectItem value="AD">AD — Moto + ônibus</SelectItem>
                  <SelectItem value="AE">AE — Moto + categoria E</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Cursos técnicos / certificações">
            <Input value={form.cursos_tecnicos} onChange={(e) => update("cursos_tecnicos", e.target.value)} maxLength={500} />
          </Field>

          <Field label="Experiência profissional">
            <Textarea rows={3} value={form.experiencia_profissional} onChange={(e) => update("experiencia_profissional", e.target.value)} maxLength={2000} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Canal preferido">
              <Select value={form.canal_preferido} onValueChange={(v: any) => update("canal_preferido", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.is_pcd} onCheckedChange={(v) => update("is_pcd", !!v)} />
                Pessoa com deficiência (PCD)
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
            <Field label="Origem do cadastro *">
              <Select value={form.origem_cadastro} onValueChange={(v) => update("origem_cadastro", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ORIGENS.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            {form.origem_cadastro === "mutirao" && (
              <Field label="Ação / Mutirão">
                <Select value={form.acao_mutirao_id} onValueChange={(v) => update("acao_mutirao_id", v)}>
                  <SelectTrigger><SelectValue placeholder={acoes.length ? "Selecione" : "Nenhuma ação cadastrada"} /></SelectTrigger>
                  <SelectContent>
                    {acoes.map((a) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Cadastrar
          </Button>
        </DialogFooter>
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}