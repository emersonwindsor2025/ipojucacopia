import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, CheckCircle2, AlertCircle, Clock, FileSearch, ArrowLeft, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

const maskCPF = (v: string) =>
  v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const publicClient = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
);

type Resultado = {
  protocolo: string;
  nome: string;
  status: string;
  extracao_status: string | null;
  extracao_erro: string | null;
  created_at: string;
  verificado_em: string | null;
  candidato_ativado: boolean;
};

type EtapaKey = "inscrito" | "processando" | "erro" | "verificado" | "concluido";

function derivarEtapa(r: Resultado): EtapaKey {
  if (r.extracao_erro) return "erro";
  if (r.candidato_ativado) return "concluido";
  if (r.verificado_em || r.status === "aprovado" || r.status === "verificado") return "verificado";
  if (r.extracao_status === "processando") return "processando";
  return "inscrito";
}

const ETAPAS: { key: EtapaKey; label: string; descricao: string; icon: any }[] = [
  { key: "inscrito", label: "Inscrito", descricao: "Documentos recebidos com sucesso.", icon: CheckCircle2 },
  { key: "processando", label: "Processando", descricao: "Nossa IA está lendo seu currículo.", icon: FileSearch },
  { key: "verificado", label: "Verificado pela Secretaria", descricao: "Seus documentos foram validados.", icon: Clock },
  { key: "concluido", label: "Concluído", descricao: "Cadastro ativo. Empresas já podem te encontrar!", icon: CheckCircle2 },
];

function formatDate(s: string | null) {
  if (!s) return "—";
  try { return new Date(s).toLocaleString("pt-BR"); } catch { return "—"; }
}

export default function MutiraoStatus() {
  const [params] = useSearchParams();
  const [protocolo, setProtocolo] = useState(params.get("p") || "");
  const [cpf, setCpf] = useState("");
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => { document.title = "Acompanhar Cadastro — Mutirão Suape"; }, []);

  const consultar = async () => {
    const p = protocolo.trim().toUpperCase();
    const c = cpf.replace(/\D/g, "");
    if (!p) return toast.error("Informe o número do protocolo");
    if (c.length !== 11) return toast.error("Informe o CPF completo");
    setLoading(true);
    setResultado(null);
    try {
      const { data, error } = await publicClient.rpc("consultar_status_mutirao", {
        _protocolo: p,
        _cpf: c,
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        toast.error("Cadastro não encontrado. Verifique protocolo e CPF.");
        return;
      }
      setResultado(row as Resultado);
    } catch (e: any) {
      console.error(e?.message ?? "erro");
      toast.error("Erro ao consultar. Tente novamente em instantes.");
    } finally {
      setLoading(false);
    }
  };

  const etapaAtual = resultado ? derivarEtapa(resultado) : null;
  const erro = etapaAtual === "erro";
  const idxAtual = etapaAtual && etapaAtual !== "erro"
    ? ETAPAS.findIndex((e) => e.key === etapaAtual)
    : -1;

  return (
    <div className="min-h-screen bg-[#F4F6F5] font-[Inter,sans-serif] pb-16">
      <header className="bg-gradient-to-br from-[#00875A] to-[#004d34] text-white px-4 py-6 sm:py-8">
        <div className="max-w-xl mx-auto">
          <Link to="/mutirao-suape" className="inline-flex items-center gap-1 text-white/80 text-sm hover:text-white mb-3">
            <ArrowLeft className="w-4 h-4" /> Voltar ao mutirão
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight font-[Sora,sans-serif]">
            Acompanhar Cadastro
          </h1>
          <p className="mt-2 text-sm text-white/80">
            Consulte a situação do seu cadastro no Mutirão de Emprego do Complexo Suape.
          </p>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-6 space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-gray-700">Protocolo</Label>
            <Input
              value={protocolo}
              onChange={(e) => setProtocolo(e.target.value.toUpperCase())}
              placeholder="SUP00000000"
              className="h-12 font-mono"
              maxLength={20}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-gray-700">CPF</Label>
            <Input
              inputMode="numeric"
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              placeholder="000.000.000-00"
              className="h-12"
            />
          </div>
          <Button
            onClick={consultar}
            disabled={loading}
            className="w-full h-12 bg-[#00875A] hover:bg-[#006e49]"
          >
            {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> Consultando...</>) : (<><Search className="w-4 h-4" /> Consultar status</>)}
          </Button>
        </div>

        {resultado && (
          <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 animate-fade-in space-y-5">
            <div>
              <p className="text-xs text-gray-500">Protocolo</p>
              <p className="font-mono font-bold text-[#00875A] text-lg">{resultado.protocolo}</p>
              <p className="mt-2 text-sm text-gray-700">
                Olá, <strong>{resultado.nome.split(" ")[0]}</strong>. Cadastro enviado em {formatDate(resultado.created_at)}.
              </p>
            </div>

            {erro ? (
              <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900 text-sm">Houve um problema ao processar seu currículo</p>
                  <p className="text-xs text-red-800 mt-1">
                    {resultado.extracao_erro || "Não foi possível ler o arquivo enviado."}
                  </p>
                  <p className="text-xs text-red-800 mt-2">
                    Não se preocupe: nossa equipe foi notificada e entrará em contato pelo celular cadastrado. Você também pode refazer o cadastro com um arquivo mais nítido.
                  </p>
                </div>
              </div>
            ) : (
              <ol className="space-y-3">
                {ETAPAS.map((e, i) => {
                  const Icon = e.icon;
                  const done = i < idxAtual;
                  const current = i === idxAtual;
                  const pending = i > idxAtual;
                  return (
                    <li key={e.key} className="flex gap-3">
                      <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${done ? "bg-[#00875A] text-white" : current ? "bg-[#00875A]/15 text-[#00875A] ring-2 ring-[#00875A]" : "bg-gray-100 text-gray-400"}`}>
                        {current && e.key === "processando"
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <Icon className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 pt-1">
                        <p className={`text-sm font-semibold ${pending ? "text-gray-400" : "text-gray-900"}`}>{e.label}</p>
                        <p className={`text-xs ${pending ? "text-gray-400" : "text-gray-600"}`}>{e.descricao}</p>
                      </div>
                      {done && <CheckCircle2 className="w-5 h-5 text-[#00875A] flex-shrink-0" />}
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="rounded-xl bg-gray-50 p-3 text-xs text-gray-700 space-y-1">
              <div className="flex justify-between"><span>Status geral</span><strong>{resultado.status}</strong></div>
              <div className="flex justify-between"><span>Extração de currículo</span><strong>{resultado.extracao_status || "—"}</strong></div>
              <div className="flex justify-between"><span>Verificado em</span><strong>{formatDate(resultado.verificado_em)}</strong></div>
            </div>

            <Button
              variant="outline"
              onClick={consultar}
              disabled={loading}
              className="w-full h-11"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Atualizar status"}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}