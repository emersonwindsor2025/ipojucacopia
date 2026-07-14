import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { CheckCircle2, FileText, Upload, Loader2, ArrowLeft, ArrowRight } from "lucide-react";

// ====== Helpers de máscara/validação ======
const maskCPF = (v: string) =>
  v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
};

const maskCEP = (v: string) => v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

const validateCPF = (cpf: string): boolean => {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += parseInt(d[i]) * (10 - i);
  let r = (s * 10) % 11;
  if (r === 10) r = 0;
  if (r !== parseInt(d[9])) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += parseInt(d[i]) * (11 - i);
  r = (s * 10) % 11;
  if (r === 10) r = 0;
  return r === parseInt(d[10]);
};

const gerarProtocolo = () =>
  "SUP" + Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join("");

const mutiraoPublicClient = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);

type FormState = {
  nome: string; cpf: string; telefone: string; email: string;
  cep: string; rua: string; numero: string; complemento: string;
  bairro: string; cidade: string; uf: string;
  docIdentidade: File | null; comprovante: File | null; curriculo: File | null;
  aceite: boolean;
};

const initial: FormState = {
  nome: "", cpf: "", telefone: "", email: "",
  cep: "", rua: "", numero: "", complemento: "",
  bairro: "", cidade: "", uf: "",
  docIdentidade: null, comprovante: null, curriculo: null,
  aceite: false,
};

const ETAPAS = ["Dados", "Endereço", "Documentos", "Confirmar"];

export default function MutiraoSuape() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initial);
  const [submitting, setSubmitting] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [success, setSuccess] = useState<{ protocolo: string; telefone: string } | null>(null);

  useEffect(() => {
    document.title = "Mutirão de Emprego — Complexo Suape";
  }, []);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const buscarCEP = async (cep: string) => {
    const d = cep.replace(/\D/g, "");
    if (d.length !== 8) return;
    setCepLoading(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const data = await r.json();
      if (data.erro) { toast.error("CEP não encontrado"); return; }
      setForm((f) => ({
        ...f,
        rua: data.logradouro || f.rua,
        bairro: data.bairro || f.bairro,
        cidade: data.localidade || f.cidade,
        uf: data.uf || f.uf,
      }));
    } catch { toast.error("Erro ao buscar CEP"); }
    finally { setCepLoading(false); }
  };

  const validarEtapa = (): boolean => {
    if (step === 0) {
      if (form.nome.trim().split(/\s+/).length < 2) return toast.error("Informe nome completo"), false;
      if (!validateCPF(form.cpf)) return toast.error("CPF inválido"), false;
      if (form.telefone.replace(/\D/g, "").length < 10) return toast.error("Celular inválido"), false;
      if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("E-mail inválido"), false;
    }
    if (step === 1) {
      for (const [k, l] of [["cep","CEP"],["rua","Rua"],["numero","Número"],["bairro","Bairro"],["cidade","Município"],["uf","UF"]] as const) {
        if (!String(form[k as keyof FormState]).trim()) return toast.error(`Preencha: ${l}`), false;
      }
    }
    if (step === 2) {
      if (!form.docIdentidade) return toast.error("Anexe documento de identidade"), false;
      if (!form.comprovante) return toast.error("Anexe comprovante de residência"), false;
      if (!form.curriculo) return toast.error("Anexe currículo"), false;
      const MAX = 5 * 1024 * 1024; // 5 MB por arquivo
      const TIPOS_PERMITIDOS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
      for (const [f, l] of [[form.docIdentidade, "Identidade"], [form.comprovante, "Comprovante"], [form.curriculo, "Currículo"]] as const) {
        if (f && f.size > MAX) return toast.error(`${l}: arquivo maior que 5 MB. Reduza a qualidade da foto ou use PDF compactado.`), false;
        if (f && !TIPOS_PERMITIDOS.includes(f.type)) return toast.error(`${l}: envie apenas JPG, PNG, WEBP ou PDF.`), false;
      }
    }
    if (step === 3 && !form.aceite) return toast.error("Marque o aceite para enviar"), false;
    return true;
  };

  const proximo = () => { if (validarEtapa()) setStep((s) => Math.min(3, s + 1)); };
  const voltar = () => setStep((s) => Math.max(0, s - 1));

  const uploadFile = async (protocolo: string, slug: string, file: File) => {
    const ext = file.name.split(".").pop() || "bin";
    const path = `${protocolo}/${slug}.${ext}`;
    const { error } = await mutiraoPublicClient.storage.from("documentos-mutirao").upload(path, file);
    if (error) throw error;
    return path;
  };

  const enviar = async () => {
    if (!validarEtapa()) return;
    setSubmitting(true);
    try {
      const protocolo = gerarProtocolo();
      const [pId, pCo, pCu] = await Promise.all([
        uploadFile(protocolo, "doc-identidade", form.docIdentidade!),
        uploadFile(protocolo, "comprovante-residencia", form.comprovante!),
        uploadFile(protocolo, "curriculo", form.curriculo!),
      ]);

      // Captura IP público (best-effort, não bloqueia em caso de falha)
      let ip: string | null = null;
      try {
        const r = await fetch("https://api.ipify.org?format=json");
        if (r.ok) ip = (await r.json())?.ip ?? null;
      } catch (_) { /* ignora */ }

      // Captura geolocalização do navegador (best-effort, com timeout)
      let lat: number | null = null;
      let lng: number | null = null;
      let acc: number | null = null;
      let geoSource: string | null = null;
      try {
        const pos = await new Promise<GeolocationPosition | null>((resolve) => {
          if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
          const to = setTimeout(() => resolve(null), 6000);
          navigator.geolocation.getCurrentPosition(
            (p) => { clearTimeout(to); resolve(p); },
            () => { clearTimeout(to); resolve(null); },
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
          );
        });
        if (pos) {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          acc = pos.coords.accuracy ?? null;
          geoSource = "gps";
        }
      } catch (_) { /* ignora */ }
      // Fallback por IP se navegador não autorizou
      if (lat == null && ip) {
        try {
          const r = await fetch(`https://ipapi.co/${ip}/json/`);
          if (r.ok) {
            const j = await r.json();
            if (typeof j.latitude === "number" && typeof j.longitude === "number") {
              lat = j.latitude; lng = j.longitude; acc = null; geoSource = "ip";
            }
          }
        } catch (_) { /* ignora */ }
      }

      const { error } = await mutiraoPublicClient.from("cadastros_mutirao").insert({
        protocolo,
        nome: form.nome.trim(),
        cpf: form.cpf.replace(/\D/g, ""),
        telefone: form.telefone.replace(/\D/g, ""),
        email: form.email.trim() || null,
        cep: form.cep.replace(/\D/g, ""),
        rua: form.rua, numero: form.numero, complemento: form.complemento || null,
        bairro: form.bairro, cidade: form.cidade, uf: form.uf.toUpperCase(),
        doc_identidade_url: pId,
        comprovante_residencia_url: pCo,
        curriculo_url: pCu,
        ip_address: ip,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : null,
        latitude: lat,
        longitude: lng,
        geo_accuracy: acc,
        geo_source: geoSource,
      });
      if (error) throw error;

      // Dispara extração do CV em background (não bloqueia)
      mutiraoPublicClient.functions.invoke("processar-cv-mutirao", {
        body: { protocolo },
      }).catch((e) => console.error("extração CV falhou", e?.message ?? ""));

      // SMS é enviado pelo backend dentro de processar-cv-mutirao (com CRON_SECRET).

      setSuccess({ protocolo, telefone: form.telefone });
    } catch (e: any) {
      console.error(e?.message ?? "erro");
      const msg = String(e?.message || "");
      const traduzido = /row-level security/i.test(msg)
        ? "Não foi possível enviar agora. Tente novamente em instantes."
        : /limite de cadastros excedido/i.test(msg)
        ? "Muitos cadastros enviados recentemente. Aguarde 1 hora para tentar novamente."
        : /failed to fetch|networkerror|network request failed/i.test(msg)
        ? "Falha de conexão. Verifique sua internet e tente novamente."
        : /mime type|not supported|unsupported/i.test(msg)
        ? "Tipo de arquivo não permitido. Envie JPG, PNG, WEBP ou PDF."
        : /timeout/i.test(msg)
        ? "Tempo de conexão esgotado. Tente novamente."
        : msg || "Erro ao enviar cadastro";
      toast.error(traduzido);
    } finally { setSubmitting(false); }
  };

  const resetar = () => { setForm(initial); setStep(0); setSuccess(null); };

  // ====== Tela de sucesso ======
  if (success) {
    return (
      <div className="min-h-screen bg-[#F4F6F5] font-[Inter,sans-serif]">
        <Header />
        <main className="max-w-xl mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 text-center animate-fade-in">
            <div className="mx-auto w-20 h-20 rounded-full bg-[#00875A]/10 flex items-center justify-center animate-[pop_0.4s_ease-out]">
              <CheckCircle2 className="w-12 h-12 text-[#00875A]" strokeWidth={2.5} />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900 font-[Sora,sans-serif]">Cadastro enviado!</h1>
            <p className="mt-2 text-gray-600">Seu protocolo é:</p>
            <p className="mt-1 text-2xl font-mono font-bold text-[#00875A]">{success.protocolo}</p>

            <div className="mt-6 bg-blue-50 border border-blue-100 text-left rounded-xl p-4 text-sm text-blue-900">
              📱 Uma mensagem SMS foi enviada para <strong>{success.telefone}</strong> confirmando o recebimento dos seus documentos.
            </div>

            <div className="mt-6 text-left">
              <h2 className="font-semibold text-gray-900 mb-3 font-[Sora,sans-serif]">Próximas etapas</h2>
              <ol className="space-y-2 text-sm text-gray-700">
                {[
                  "Secretaria verifica seus documentos em até 3 dias úteis",
                  "Você receberá um SMS confirmando o cadastro completo",
                  "Currículo fica disponível para empresas do Complexo Suape",
                  "Aguarde contato pelo celular cadastrado",
                ].map((t, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#00875A] text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </div>

            <Button onClick={resetar} className="mt-8 w-full bg-[#00875A] hover:bg-[#006e49] h-12 text-base">
              Fazer novo cadastro
            </Button>
            <a
              href={`/mutirao-suape/status?p=${success.protocolo}`}
              className="mt-3 block w-full text-center h-12 leading-[3rem] rounded-md border border-[#00875A] text-[#00875A] font-medium hover:bg-[#00875A]/5"
            >
              Acompanhar meu cadastro
            </a>
          </div>
        </main>
        <style>{`@keyframes pop{0%{transform:scale(0)}70%{transform:scale(1.15)}100%{transform:scale(1)}}`}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F5] font-[Inter,sans-serif] pb-24">
      <Header />

      {/* Barra de progresso fixa */}
      <div className="sticky top-0 z-40 bg-white border-b shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between text-xs font-medium">
            {ETAPAS.map((label, i) => (
              <div key={label} className="flex-1 flex flex-col items-center">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${i <= step ? "bg-[#00875A] text-white" : "bg-gray-200 text-gray-500"}`}>
                  {i + 1}
                </div>
                <span className={`mt-1 ${i === step ? "text-[#00875A] font-semibold" : "text-gray-500"}`}>{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 h-1 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#00875A] transition-all duration-300" style={{ width: `${((step + 1) / 4) * 100}%` }} />
          </div>
        </div>
      </div>

      <main className="max-w-xl mx-auto px-4 py-6">
        <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-6">
          {step === 0 && <StepDados form={form} update={update} />}
          {step === 1 && <StepEndereco form={form} update={update} onCEPBlur={buscarCEP} cepLoading={cepLoading} />}
          {step === 2 && <StepDocumentos form={form} update={update} />}
          {step === 3 && <StepRevisao form={form} update={update} />}

          <div className="mt-6 flex gap-3">
            {step > 0 && (
              <Button type="button" variant="outline" onClick={voltar} className="flex-1 h-12">
                <ArrowLeft className="w-4 h-4" /> Voltar
              </Button>
            )}
            {step < 3 ? (
              <Button type="button" onClick={proximo} className="flex-1 h-12 bg-[#00875A] hover:bg-[#006e49]">
                Avançar <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button type="button" onClick={enviar} disabled={submitting} className="flex-1 h-12 bg-[#00875A] hover:bg-[#006e49]">
                {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>) : "Enviar cadastro"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Header() {
  return (
    <header className="bg-gradient-to-br from-[#00875A] to-[#004d34] text-white px-4 py-6 sm:py-8">
      <div className="max-w-xl mx-auto">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-medium animate-pulse">
          <span className="w-2 h-2 rounded-full bg-green-300" /> Cadastro aberto · 2026
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold leading-tight font-[Sora,sans-serif]">
          Mutirão de Emprego
        </h1>
        <p className="text-white/90 font-[Sora,sans-serif] font-medium">Complexo Suape</p>
        <p className="mt-2 text-sm text-white/80">Cadastre-se em poucos minutos e receba oportunidades das empresas do Complexo Suape.</p>
      </div>
    </header>
  );
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-gray-700">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      {children}
    </div>
  );
}

function StepDados({ form, update }: any) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900 font-[Sora,sans-serif]">Dados pessoais</h2>
      <Field label="Nome completo" required>
        <Input value={form.nome} onChange={(e) => update("nome", e.target.value)} placeholder="Seu nome completo" className="h-12" />
      </Field>
      <Field label="CPF" required>
        <Input inputMode="numeric" value={form.cpf} onChange={(e) => update("cpf", maskCPF(e.target.value))} placeholder="000.000.000-00" className="h-12" />
      </Field>
      <Field label="Celular (WhatsApp/SMS)" required>
        <Input inputMode="numeric" value={form.telefone} onChange={(e) => update("telefone", maskPhone(e.target.value))} placeholder="(81) 99999-9999" className="h-12" />
      </Field>
      <Field label="E-mail (opcional)">
        <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="seu@email.com" className="h-12" />
      </Field>
    </div>
  );
}

function StepEndereco({ form, update, onCEPBlur, cepLoading }: any) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900 font-[Sora,sans-serif]">Endereço</h2>
      <Field label="CEP" required>
        <div className="relative">
          <Input inputMode="numeric" value={form.cep}
            onChange={(e) => {
              const v = maskCEP(e.target.value);
              update("cep", v);
              if (v.replace(/\D/g, "").length === 8) onCEPBlur(v);
            }}
            placeholder="00000-000" className="h-12" />
          {cepLoading && <Loader2 className="absolute right-3 top-3.5 w-5 h-5 animate-spin text-gray-400" />}
        </div>
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2"><Field label="Rua" required><Input value={form.rua} onChange={(e) => update("rua", e.target.value)} className="h-12" /></Field></div>
        <Field label="Número" required><Input value={form.numero} onChange={(e) => update("numero", e.target.value)} className="h-12" /></Field>
      </div>
      <Field label="Complemento"><Input value={form.complemento} onChange={(e) => update("complemento", e.target.value)} className="h-12" /></Field>
      <Field label="Bairro" required><Input value={form.bairro} onChange={(e) => update("bairro", e.target.value)} className="h-12" /></Field>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2"><Field label="Município" required><Input value={form.cidade} onChange={(e) => update("cidade", e.target.value)} className="h-12" /></Field></div>
        <Field label="UF" required><Input maxLength={2} value={form.uf} onChange={(e) => update("uf", e.target.value.toUpperCase())} className="h-12 uppercase" /></Field>
      </div>
    </div>
  );
}

function FileUpload({ label, file, accept, onChange }: { label: string; file: File | null; accept: string; onChange: (f: File | null) => void }) {
  const id = `file-${label.replace(/\s/g, "")}`;
  return (
    <div>
      <Label className="text-sm font-medium text-gray-700">{label}<span className="text-red-500 ml-0.5">*</span></Label>
      <label htmlFor={id} className={`mt-1.5 flex items-center gap-3 p-4 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${file ? "border-[#00875A] bg-[#00875A]/5" : "border-gray-300 hover:border-gray-400 bg-gray-50"}`}>
        {file ? <FileText className="w-6 h-6 text-[#00875A] flex-shrink-0" /> : <Upload className="w-6 h-6 text-gray-400 flex-shrink-0" />}
        <div className="min-w-0 flex-1">
          {file ? (
            <>
              <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
              <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(0)} KB · toque para trocar</p>
            </>
          ) : (
            <p className="text-sm text-gray-600">Toque para selecionar arquivo</p>
          )}
        </div>
      </label>
      <input id={id} type="file" accept={accept} className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] || null)} />
    </div>
  );
}

function StepDocumentos({ form, update }: any) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-gray-900 font-[Sora,sans-serif]">Documentos</h2>
      <p className="text-sm text-gray-600">Anexe fotos ou PDFs legíveis dos 3 documentos abaixo.</p>
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
        <strong>Tamanho máximo: 5 MB por arquivo.</strong> Para evitar falhas no envio pelo celular (3G/4G), o ideal é entre <strong>1 e 3 MB</strong>. Dicas:
        <ul className="mt-1 ml-4 list-disc">
          <li>Use a câmera do celular em qualidade <em>média</em> (não máxima).</li>
          <li>Prefira <strong>JPG</strong> a PDF para fotos de documentos.</li>
          <li>PDFs com várias páginas: compacte antes de enviar.</li>
        </ul>
      </div>
      <FileUpload label="Documento de identidade (RG, CPF ou CNH)" file={form.docIdentidade} accept="image/*,application/pdf" onChange={(f) => update("docIdentidade", f)} />
      <FileUpload label="Comprovante de residência" file={form.comprovante} accept="image/*,application/pdf" onChange={(f) => update("comprovante", f)} />
      <FileUpload label="Currículo" file={form.curriculo} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(f) => update("curriculo", f)} />
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
}

function StepRevisao({ form, update }: any) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900 font-[Sora,sans-serif]">Revise e confirme</h2>
      <div className="rounded-xl bg-gray-50 px-4 py-2">
        <Row label="Nome" value={form.nome} />
        <Row label="CPF" value={form.cpf} />
        <Row label="Celular" value={form.telefone} />
        <Row label="E-mail" value={form.email || "—"} />
        <Row label="CEP" value={form.cep} />
        <Row label="Endereço" value={`${form.rua}, ${form.numero}${form.complemento ? " - " + form.complemento : ""}`} />
        <Row label="Bairro" value={form.bairro} />
        <Row label="Município/UF" value={`${form.cidade}/${form.uf}`} />
        <Row label="Identidade" value={form.docIdentidade?.name} />
        <Row label="Comprovante" value={form.comprovante?.name} />
        <Row label="Currículo" value={form.curriculo?.name} />
      </div>
      <label className="flex gap-3 items-start p-4 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
        <Checkbox checked={form.aceite} onCheckedChange={(c) => update("aceite", !!c)} className="mt-0.5" />
        <span className="text-sm text-gray-700 leading-relaxed">
          Declaro que as informações são verdadeiras e autorizo a Secretaria de Desenvolvimento Econômico de Ipojuca a utilizar meus dados para fins de empregabilidade.
        </span>
      </label>
    </div>
  );
}