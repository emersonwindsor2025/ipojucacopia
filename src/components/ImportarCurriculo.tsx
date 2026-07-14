import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DateBRInput } from "@/components/ui/date-br-input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Upload, FileText, CheckCircle2, AlertTriangle, Loader2, X, User, Mail, Phone, MapPin, GraduationCap, Briefcase, Brain, ChevronLeft, ChevronRight, Users, Camera
} from "lucide-react";
import { toast } from "sonner";
import { validarCandidato, type FieldErrors } from "./importar-curriculo/candidatoSchema";
import { AuditoriaExtracao } from "./importar-curriculo/AuditoriaExtracao";

const ORIGENS = [
  { v: "atendimento", l: "Atendimento presencial" },
  { v: "mutirao", l: "Mutirão / Ação" },
  { v: "whatsapp", l: "WhatsApp" },
  { v: "telefone", l: "Telefone" },
  { v: "indicacao", l: "Indicação" },
  { v: "outro", l: "Outro" },
];

interface ExtractedData {
  nome_completo: string;
  cpf?: string | null;
  email?: string | null;
  telefone?: string | null;
  telefone_secundario?: string | null;
  data_nascimento?: string | null;
  sexo?: string | null;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  escolaridade?: string | null;
  cursos_tecnicos?: string | null;
  experiencia_profissional?: string | null;
  area_atuacao_desejada?: string | null;
  skills?: string[];
  idioma?: string | null;
  cnh?: string | null;
  situacao_atual?: string | null;
  is_pcd?: boolean;
  como_chamar?: string | null;
  curso_desejado?: string | null;
  interesse_curso?: boolean;
  quer_empreender?: boolean;
  tem_mei?: boolean;
  horario_preferido?: string | null;
  canal_preferido?: string | null;
  horarios_preferidos?: string[];
  canais_preferidos?: string[];
}

interface DuplicateCandidate {
  id: string;
  nome_completo: string;
  email: string | null;
  telefone: string | null;
  user_id: string;
}

interface CandidateResult {
  dados_extraidos: ExtractedData;
  duplicata: DuplicateCandidate | null;
}

type CandidateStatus = "pending" | "saved" | "merged" | "skipped";

interface CandidateEntry {
  result: CandidateResult;
  editedData: ExtractedData;
  status: CandidateStatus;
}

type ImportStep = "upload" | "processing" | "review" | "done" | "error";

interface Props {
  forUserId?: string;
  onComplete?: () => void;
}

export function ImportarCurriculo({ forUserId, onComplete }: Props) {
  const { user, session } = useAuth();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<ImportStep>("upload");
  const [files, setFiles] = useState<File[]>([]);
  const [candidates, setCandidates] = useState<CandidateEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [arquivoPath, setArquivoPath] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<number, FieldErrors>>({});
  const [newSkill, setNewSkill] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [origemCadastro, setOrigemCadastro] = useState<string>("atendimento");
  const [acaoMutiraoId, setAcaoMutiraoId] = useState<string>("");
  const [acoes, setAcoes] = useState<{ id: string; nome: string }[]>([]);

  useEffect(() => {
    supabase
      .from("acoes_mutirao")
      .select("id,nome")
      .eq("status", "ativo")
      .order("data_inicio", { ascending: false })
      .then(({ data }) => setAcoes((data as any) || []));
  }, []);

  const resetState = () => {
    setStep("upload");
    setFiles([]);
    setCandidates([]);
    setCurrentIndex(0);
    setErrorMsg("");
    setSaving(false);
    setArquivoPath(null);
    setFieldErrors({});
  };

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    if (list.length === 0) return;
    const ALLOWED = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
    for (const f of list) {
      if (!ALLOWED.includes(f.type)) {
        toast.error(`Tipo inválido: ${f.name}`);
        return;
      }
      if (f.size > 20 * 1024 * 1024) {
        toast.error(`${f.name} excede 20MB`);
        return;
      }
    }
    setFiles((prev) => {
      const combined = [...prev, ...list].slice(0, 10);
      if (prev.length + list.length > 10) toast.warning("Máximo de 10 páginas/imagens");
      return combined;
    });
    // permite re-selecionar o mesmo arquivo
    e.target.value = "";
  }, []);

  const handleUpload = async () => {
    if (files.length === 0 || !session) return;
    setStep("processing");

    try {
      const formData = new FormData();
      for (const f of files) formData.append("files", f);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/importar-curriculo`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
          body: formData,
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: "Erro desconhecido" }));
        throw new Error(err.error || `Erro ${response.status}`);
      }

      const data = await response.json();
      const candidatosList: CandidateResult[] = data.candidatos || [];

      if (candidatosList.length === 0) {
        throw new Error("Nenhum candidato encontrado no PDF");
      }

      setCandidates(
        candidatosList.map((r) => ({
          result: r,
          editedData: { ...r.dados_extraidos },
          status: "pending" as CandidateStatus,
        }))
      );
      setArquivoPath(data.arquivo_path);
      setCurrentIndex(0);
      setStep("review");

      if (candidatosList.length > 1) {
        toast.info(`${candidatosList.length} candidatos encontrados no PDF!`);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
      setStep("error");
    }
  };

  const current = candidates[currentIndex];
  const pendingCount = candidates.filter((c) => c.status === "pending").length;
  const savedCount = candidates.filter((c) => c.status === "saved" || c.status === "merged").length;

  const updateField = (field: keyof ExtractedData, value: any) => {
    setCandidates((prev) =>
      prev.map((c, i) =>
        i === currentIndex ? { ...c, editedData: { ...c.editedData, [field]: value } } : c
      )
    );
    // limpa erro do campo ao editar
    setFieldErrors((prev) => {
      const cur = prev[currentIndex];
      if (!cur || !(field in cur)) return prev;
      const next = { ...cur };
      delete next[field as keyof FieldErrors];
      return { ...prev, [currentIndex]: next };
    });
  };

  const markStatus = (status: CandidateStatus) => {
    setCandidates((prev) =>
      prev.map((c, i) => (i === currentIndex ? { ...c, status } : c))
    );
  };

  const goToNextPending = () => {
    const nextIdx = candidates.findIndex((c, i) => i > currentIndex && c.status === "pending");
    if (nextIdx !== -1) {
      setCurrentIndex(nextIdx);
    } else {
      const firstPending = candidates.findIndex((c) => c.status === "pending");
      if (firstPending !== -1) {
        setCurrentIndex(firstPending);
      } else {
        // All done
        setStep("done");
        queryClient.invalidateQueries({ queryKey: ["sec-base-candidatos"] });
        queryClient.invalidateQueries({ queryKey: ["candidato-perfil"] });
      }
    }
  };

  const handleSaveNew = async () => {
    if (!current || !user) return;
    const validation = validarCandidato(current.editedData);
    if (!validation.ok || !validation.data) {
      setFieldErrors((prev) => ({ ...prev, [currentIndex]: validation.errors || {} }));
      const first = Object.values(validation.errors || {})[0];
      toast.error("Corrija os campos destacados", { description: first });
      return;
    }
    setSaving(true);
    try {
      const d = validation.data;
      const userId = forUserId || user.id;
      const { error } = await supabase.from("candidatos").insert({
        user_id: userId,
        nome_completo: d.nome_completo,
        cpf: d.cpf,
        email: d.email,
        telefone: d.telefone,
        telefone_secundario: d.telefone_secundario,
        data_nascimento: d.data_nascimento,
        sexo: d.sexo,
        endereco: d.endereco,
        numero: d.numero,
        complemento: d.complemento,
        bairro: d.bairro,
        cidade: d.cidade,
        estado: d.estado,
        cep: d.cep,
        escolaridade: d.escolaridade,
        cursos_tecnicos: d.cursos_tecnicos,
        experiencia_profissional: d.experiencia_profissional,
        area_atuacao_desejada: d.area_atuacao_desejada,
        skills: d.skills,
        idioma: d.idioma,
        cnh: d.cnh,
        situacao_atual: d.situacao_atual,
        is_pcd: d.is_pcd ?? false,
        como_chamar: d.como_chamar,
        curso_desejado: d.curso_desejado,
        interesse_curso: d.interesse_curso ?? false,
        quer_empreender: d.quer_empreender ?? false,
        tem_mei: d.tem_mei ?? false,
        horario_preferido: d.horarios_preferidos?.[0] ?? d.horario_preferido,
        canal_preferido: d.canais_preferidos?.[0] ?? d.canal_preferido,
        horarios_preferidos: d.horarios_preferidos ?? [],
        canais_preferidos: d.canais_preferidos ?? [],
        origem_cadastro: origemCadastro,
        acao_mutirao_id: origemCadastro === "mutirao" ? (acaoMutiraoId || null) : null,
      });
      if (error) throw error;
      toast.success(`${d.nome_completo} cadastrado!`);
      setFieldErrors((prev) => ({ ...prev, [currentIndex]: {} }));
      markStatus("saved");
      setTimeout(goToNextPending, 300);
    } catch (err: any) {
      toast.error("Erro ao salvar", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleMerge = async () => {
    if (!current?.result.duplicata) return;
    const validation = validarCandidato(current.editedData);
    if (!validation.ok || !validation.data) {
      setFieldErrors((prev) => ({ ...prev, [currentIndex]: validation.errors || {} }));
      const first = Object.values(validation.errors || {})[0];
      toast.error("Corrija os campos destacados", { description: first });
      return;
    }
    setSaving(true);
    try {
      const d = validation.data;
      const updates: Partial<Record<string, unknown>> = {};
      const fields: (keyof ExtractedData)[] = [
        "cpf", "telefone", "telefone_secundario", "data_nascimento", "sexo",
        "endereco", "numero", "complemento", "bairro", "cidade", "estado", "cep", "escolaridade",
        "cursos_tecnicos", "experiencia_profissional", "area_atuacao_desejada",
        "skills", "idioma", "cnh", "situacao_atual", "como_chamar",
        "curso_desejado", "horario_preferido", "canal_preferido",
      ];
      for (const field of fields) {
        const val = (d as any)[field];
        if (val !== null && val !== undefined && val !== "") updates[field] = val;
      }
      if (d.is_pcd) updates.is_pcd = true;
      if (d.interesse_curso) updates.interesse_curso = true;
      if (d.quer_empreender) updates.quer_empreender = true;
      if (d.tem_mei) updates.tem_mei = true;
      if (d.horarios_preferidos && d.horarios_preferidos.length > 0) {
        updates.horarios_preferidos = d.horarios_preferidos;
        updates.horario_preferido = d.horarios_preferidos[0];
      }
      if (d.canais_preferidos && d.canais_preferidos.length > 0) {
        updates.canais_preferidos = d.canais_preferidos;
        updates.canal_preferido = d.canais_preferidos[0];
      }

      const { error } = await supabase
        .from("candidatos")
        .update(updates as any)
        .eq("id", current.result.duplicata.id);
      if (error) throw error;
      toast.success(`${d.nome_completo} atualizado!`);
      setFieldErrors((prev) => ({ ...prev, [currentIndex]: {} }));
      markStatus("merged");
      setTimeout(goToNextPending, 300);
    } catch (err: any) {
      toast.error("Erro ao atualizar", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = () => {
    markStatus("skipped");
    setTimeout(goToNextPending, 200);
  };

  const addSkill = () => {
    const v = newSkill.trim();
    if (!v) return;
    const cur = current?.editedData.skills ?? [];
    if (cur.includes(v)) {
      setNewSkill("");
      return;
    }
    updateField("skills", [...cur, v]);
    setNewSkill("");
  };

  const handleAcceptAll = async () => {
    if (!user) return;
    const userId = forUserId || user.id;
    setBulkSaving(true);
    let ok = 0;
    let fail = 0;
    const newErrors: Record<number, FieldErrors> = { ...fieldErrors };
    const updated = [...candidates];

    for (let i = 0; i < updated.length; i++) {
      const entry = updated[i];
      if (entry.status !== "pending") continue;
      const validation = validarCandidato(entry.editedData);
      if (!validation.ok || !validation.data) {
        newErrors[i] = validation.errors || {};
        fail++;
        continue;
      }
      const d = validation.data;
      try {
        if (entry.result.duplicata) {
          const updates: Record<string, unknown> = {};
          const fields: (keyof ExtractedData)[] = [
            "cpf", "telefone", "telefone_secundario", "data_nascimento", "sexo",
            "endereco", "numero", "complemento", "bairro", "cidade", "estado", "cep", "escolaridade",
            "cursos_tecnicos", "experiencia_profissional", "area_atuacao_desejada",
            "skills", "idioma", "cnh", "situacao_atual", "como_chamar",
            "curso_desejado", "horario_preferido", "canal_preferido",
          ];
          for (const f of fields) {
            const val = (d as any)[f];
            if (val !== null && val !== undefined && val !== "") updates[f] = val;
          }
          if (d.is_pcd) updates.is_pcd = true;
          if (d.interesse_curso) updates.interesse_curso = true;
          if (d.quer_empreender) updates.quer_empreender = true;
          if (d.tem_mei) updates.tem_mei = true;
          if (d.horarios_preferidos && d.horarios_preferidos.length > 0) {
            updates.horarios_preferidos = d.horarios_preferidos;
            updates.horario_preferido = d.horarios_preferidos[0];
          }
          if (d.canais_preferidos && d.canais_preferidos.length > 0) {
            updates.canais_preferidos = d.canais_preferidos;
            updates.canal_preferido = d.canais_preferidos[0];
          }
          const { error } = await supabase
            .from("candidatos")
            .update(updates as any)
            .eq("id", entry.result.duplicata.id);
          if (error) throw error;
          updated[i] = { ...entry, status: "merged" };
        } else {
          const { error } = await supabase.from("candidatos").insert({
            user_id: userId,
            nome_completo: d.nome_completo,
            cpf: d.cpf,
            email: d.email,
            telefone: d.telefone,
            telefone_secundario: d.telefone_secundario,
            data_nascimento: d.data_nascimento,
            sexo: d.sexo,
            endereco: d.endereco,
            numero: d.numero,
            complemento: d.complemento,
            bairro: d.bairro,
            cidade: d.cidade,
            estado: d.estado,
            cep: d.cep,
            escolaridade: d.escolaridade,
            cursos_tecnicos: d.cursos_tecnicos,
            experiencia_profissional: d.experiencia_profissional,
            area_atuacao_desejada: d.area_atuacao_desejada,
            skills: d.skills,
            idioma: d.idioma,
            cnh: d.cnh,
            situacao_atual: d.situacao_atual,
            is_pcd: d.is_pcd ?? false,
            como_chamar: d.como_chamar,
            curso_desejado: d.curso_desejado,
            interesse_curso: d.interesse_curso ?? false,
            quer_empreender: d.quer_empreender ?? false,
            tem_mei: d.tem_mei ?? false,
            horario_preferido: d.horarios_preferidos?.[0] ?? d.horario_preferido,
            canal_preferido: d.canais_preferidos?.[0] ?? d.canal_preferido,
            horarios_preferidos: d.horarios_preferidos ?? [],
            canais_preferidos: d.canais_preferidos ?? [],
            origem_cadastro: origemCadastro,
            acao_mutirao_id: origemCadastro === "mutirao" ? (acaoMutiraoId || null) : null,
          });
          if (error) throw error;
          updated[i] = { ...entry, status: "saved" };
        }
        newErrors[i] = {};
        ok++;
      } catch (err: any) {
        fail++;
        toast.error(`Erro em ${entry.editedData.nome_completo}`, { description: err.message });
      }
    }

    setCandidates(updated);
    setFieldErrors(newErrors);
    setBulkSaving(false);

    if (ok > 0) toast.success(`${ok} candidato(s) cadastrado(s)`);
    if (fail > 0) toast.warning(`${fail} candidato(s) com erro — revise individualmente`);

    queryClient.invalidateQueries({ queryKey: ["sec-base-candidatos"] });
    queryClient.invalidateQueries({ queryKey: ["candidato-perfil"] });

    const stillPending = updated.findIndex((c) => c.status === "pending");
    if (stillPending === -1) {
      setStep("done");
    } else {
      setCurrentIndex(stillPending);
    }
  };

  // --- RENDER ---

  if (step === "upload") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5 text-primary" />
            Importar Currículos (PDF ou imagem)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Envie um PDF ou uma ou mais fotos/imagens (JPG, PNG, WEBP) do currículo. Para currículos com várias páginas, selecione todas as fotos de uma vez (até 10) — a IA juntará o conteúdo automaticamente.
          </p>
          <div
            className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-muted-foreground/25 p-8 hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => document.getElementById("cv-upload")?.click()}
          >
            <Upload className="h-10 w-10 text-muted-foreground/50" />
            <div className="text-center">
              <p className="font-medium text-sm">Clique para enviar (selecione várias fotos se necessário)</p>
              <p className="text-xs text-muted-foreground">PDF ou imagens (JPG, PNG, WEBP) — até 10 arquivos, 20MB cada</p>
            </div>
            <input
              id="cv-upload"
              type="file"
              multiple
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                document.getElementById("cv-upload")?.click();
              }}
            >
              <Upload className="mr-2 h-4 w-4" />
              Carregar arquivo
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                document.getElementById("cv-camera")?.click();
              }}
            >
              <Camera className="mr-2 h-4 w-4" />
              Tirar foto
            </Button>
            <input
              id="cv-camera"
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Dica: no tablet/celular, use "Tirar foto" para capturar cada página do currículo. Você pode repetir para adicionar mais páginas (até 10).
          </p>

          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {files.length} arquivo(s) selecionado(s) — serão enviados como páginas do mesmo currículo, na ordem abaixo:
              </p>
              {files.map((f, idx) => (
                <div key={idx} className="flex items-center gap-3 rounded-md bg-muted p-2">
                  <Badge variant="outline" className="shrink-0">{idx + 1}</Badge>
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{(f.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 rounded-md border p-3 bg-muted/30">
            <Label className="text-xs font-medium">Origem do cadastro</Label>
            <Select value={origemCadastro} onValueChange={(v) => { setOrigemCadastro(v); if (v !== "mutirao") setAcaoMutiraoId(""); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ORIGENS.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
              </SelectContent>
            </Select>
            {origemCadastro === "mutirao" && (
              <>
                <Label className="text-xs font-medium">Ação / Mutirão</Label>
                <Select value={acaoMutiraoId} onValueChange={setAcaoMutiraoId}>
                  <SelectTrigger><SelectValue placeholder={acoes.length ? "Selecione a ação" : "Nenhuma ação ativa"} /></SelectTrigger>
                  <SelectContent>
                    {acoes.map((a) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </>
            )}
            <p className="text-[11px] text-muted-foreground">Esta origem será aplicada a todos os candidatos importados deste lote.</p>
          </div>

          <Button onClick={handleUpload} disabled={files.length === 0 || (origemCadastro === "mutirao" && !acaoMutiraoId)} className="w-full">
            <Brain className="mr-2 h-4 w-4" />
            Processar {files.length > 1 ? `${files.length} páginas ` : ""}com IA
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "processing") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <div className="text-center">
            <p className="font-medium">Processando currículos...</p>
            <p className="text-sm text-muted-foreground">A IA está identificando e extraindo os dados de cada candidato</p>
          </div>
          <Progress value={50} className="w-full max-w-xs" />
        </CardContent>
      </Card>
    );
  }

  if (step === "error") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <div className="text-center">
            <p className="font-medium">Erro ao processar</p>
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
          </div>
          <Button onClick={resetState} variant="outline">Tentar novamente</Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "done") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8">
          <CheckCircle2 className="h-10 w-10 text-accent" />
          <div className="text-center">
            <p className="font-medium">Importação concluída!</p>
            <p className="text-sm text-muted-foreground">
              {savedCount} candidato(s) salvo(s) de {candidates.length} encontrado(s)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {candidates.map((c, i) => (
              <Badge
                key={i}
                variant={c.status === "saved" || c.status === "merged" ? "default" : "secondary"}
                className="text-xs"
              >
                {c.status === "saved" && "✓ "}
                {c.status === "merged" && "↻ "}
                {c.status === "skipped" && "⊘ "}
                {c.editedData.nome_completo}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <Button onClick={resetState} variant="outline">Importar outro arquivo</Button>
            <Button
              onClick={() => {
                onComplete?.();
                resetState();
              }}
            >
              Concluir
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // REVIEW STEP — iterate through candidates
  if (step === "review" && current) {
    const d = current.editedData;
    const hasDuplicate = !!current.result.duplicata;
    const errs: FieldErrors = fieldErrors[currentIndex] || {};
    const hasAnyError = Object.keys(errs).length > 0;

    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5 text-primary" />
              Candidato {currentIndex + 1} de {candidates.length}
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-xs">
                {savedCount} salvos
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {pendingCount} pendentes
              </Badge>
            </div>
          </div>
          {/* Navigation */}
          {candidates.length > 1 && (
            <div className="flex items-center gap-1 mt-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex(currentIndex - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {candidates.map((c, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    i === currentIndex
                      ? "bg-primary"
                      : c.status === "saved" || c.status === "merged"
                      ? "bg-accent"
                      : c.status === "skipped"
                      ? "bg-muted-foreground/30"
                      : "bg-muted-foreground/50"
                  }`}
                />
              ))}
              <Button
                size="sm"
                variant="ghost"
                disabled={currentIndex === candidates.length - 1}
                onClick={() => setCurrentIndex(currentIndex + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent>
          {current.status !== "pending" && (
            <div className="mb-4 rounded-md bg-muted p-3 text-sm text-center">
              {current.status === "saved" && "✓ Candidato já salvo"}
              {current.status === "merged" && "↻ Dados mesclados com cadastro existente"}
              {current.status === "skipped" && "⊘ Candidato pulado"}
            </div>
          )}

          {hasDuplicate && current.status === "pending" && (
            <div className="mb-4 rounded-md bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-sm font-medium text-destructive flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Já existe com email: {current.result.duplicata!.email}
              </p>
              <p className="text-xs text-destructive/80 mt-0.5">
                {current.result.duplicata!.nome_completo}
              </p>
            </div>
          )}

          {hasAnyError && current.status === "pending" && (
            <div className="mb-4 rounded-md bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-sm font-medium text-destructive flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Corrija os campos antes de salvar
              </p>
              <ul className="text-xs text-destructive/80 mt-1 list-disc pl-5 space-y-0.5">
                {Object.entries(errs).slice(0, 5).map(([k, v]) => (
                  <li key={k}><strong>{k}:</strong> {v}</li>
                ))}
              </ul>
            </div>
          )}

          <AuditoriaExtracao
            original={current.result.dados_extraidos as unknown as Record<string, unknown>}
            edited={current.editedData as unknown as Record<string, unknown>}
          />

          <ScrollArea className="h-[65vh] pr-2">
            <div className="space-y-4 pr-2 pb-4">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
                  <User className="h-4 w-4" /> Dados Pessoais
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldInput label="Nome completo *" value={d.nome_completo} onChange={(v) => updateField("nome_completo", v)} disabled={current.status !== "pending"} error={errs.nome_completo} />
                  <FieldInput label="Como chamar" value={d.como_chamar ?? ""} onChange={(v) => updateField("como_chamar", v)} disabled={current.status !== "pending"} error={errs.como_chamar} />
                  <FieldInput
                    label="CPF *"
                    value={d.cpf ?? ""}
                    onChange={(v) => updateField("cpf", v.replace(/\D/g, "").slice(0, 11))}
                    disabled={current.status !== "pending"}
                    error={errs.cpf}
                  />
                  <FieldInput label="Email" value={d.email ?? ""} onChange={(v) => updateField("email", v)} icon={<Mail className="h-3.5 w-3.5" />} disabled={current.status !== "pending"} error={errs.email} />
                  <FieldInput label="Telefone" value={d.telefone ?? ""} onChange={(v) => updateField("telefone", v)} icon={<Phone className="h-3.5 w-3.5" />} disabled={current.status !== "pending"} error={errs.telefone} />
                  <FieldInput label="Telefone secundário" value={d.telefone_secundario ?? ""} onChange={(v) => updateField("telefone_secundario", v)} icon={<Phone className="h-3.5 w-3.5" />} disabled={current.status !== "pending"} error={errs.telefone_secundario} />
                  <div>
                    <Label className="text-xs text-muted-foreground">Data de nascimento</Label>
                    <DateBRInput
                      value={d.data_nascimento ?? ""}
                      onChange={(v) => updateField("data_nascimento", v)}
                      disabled={current.status !== "pending"}
                      className="mt-1"
                    />
                    {errs.data_nascimento && (
                      <p className="mt-1 text-xs text-destructive">{errs.data_nascimento}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Sexo</Label>
                    <div className="mt-1 flex gap-4">
                      {[
                        { v: "masculino", l: "Masculino" },
                        { v: "feminino", l: "Feminino" },
                      ].map((opt) => (
                        <label key={opt.v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                          <input
                            type="radio"
                            name={`sexo-${currentIndex}`}
                            checked={d.sexo === opt.v}
                            onChange={() => updateField("sexo", opt.v)}
                            disabled={current.status !== "pending"}
                          />
                          {opt.l}
                        </label>
                      ))}
                      {d.sexo && (
                        <button
                          type="button"
                          className="text-xs text-muted-foreground hover:text-destructive"
                          onClick={() => updateField("sexo", null)}
                          disabled={current.status !== "pending"}
                        >
                          limpar
                        </button>
                      )}
                    </div>
                    {errs.sexo && <p className="text-xs text-destructive mt-1">{errs.sexo}</p>}
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
                  <MapPin className="h-4 w-4" /> Endereço
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Endereço detalhado é obrigatório e usado para georreferenciamento do candidato.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldInput label="Logradouro (rua/avenida) *" value={d.endereco ?? ""} onChange={(v) => updateField("endereco", v)} disabled={current.status !== "pending"} error={errs.endereco} />
                  <FieldInput label="Número" value={d.numero ?? ""} onChange={(v) => updateField("numero", v)} disabled={current.status !== "pending"} error={errs.numero} />
                  <FieldInput label="Complemento" value={d.complemento ?? ""} onChange={(v) => updateField("complemento", v)} disabled={current.status !== "pending"} error={errs.complemento} />
                  <FieldInput label="Bairro *" value={d.bairro ?? ""} onChange={(v) => updateField("bairro", v)} disabled={current.status !== "pending"} error={errs.bairro} />
                  <FieldInput label="Cidade *" value={d.cidade ?? ""} onChange={(v) => updateField("cidade", v)} disabled={current.status !== "pending"} error={errs.cidade} />
                  <FieldInput label="UF" value={d.estado ?? ""} onChange={(v) => updateField("estado", v.toUpperCase().slice(0, 2))} disabled={current.status !== "pending"} error={errs.estado} />
                  <FieldInput label="CEP" value={d.cep ?? ""} onChange={(v) => updateField("cep", v)} disabled={current.status !== "pending"} error={errs.cep} />
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
                  <GraduationCap className="h-4 w-4" /> Formação
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldInput label="Escolaridade" value={d.escolaridade ?? ""} onChange={(v) => updateField("escolaridade", v)} disabled={current.status !== "pending"} error={errs.escolaridade} />
                  <FieldInput label="Idioma" value={d.idioma ?? ""} onChange={(v) => updateField("idioma", v)} disabled={current.status !== "pending"} error={errs.idioma} />
                  <FieldInput label="CNH (A,B,AB,C,D,E,ACC)" value={d.cnh ?? ""} onChange={(v) => updateField("cnh", v)} disabled={current.status !== "pending"} error={errs.cnh} />
                  <FieldInput label="Curso desejado" value={d.curso_desejado ?? ""} onChange={(v) => updateField("curso_desejado", v)} disabled={current.status !== "pending"} error={errs.curso_desejado} />
                </div>
                <div className="mt-3">
                  <Label className="text-xs text-muted-foreground">Cursos técnicos / certificações</Label>
                  <textarea
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm min-h-[100px]"
                    value={d.cursos_tecnicos ?? ""}
                    onChange={(e) => updateField("cursos_tecnicos", e.target.value)}
                    disabled={current.status !== "pending"}
                  />
                  {errs.cursos_tecnicos && <p className="text-xs text-destructive mt-1">{errs.cursos_tecnicos}</p>}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={d.interesse_curso ?? false}
                    onChange={(e) => updateField("interesse_curso", e.target.checked)}
                    className="rounded"
                    disabled={current.status !== "pending"}
                  />
                  <Label className="text-sm">Tem interesse em fazer cursos</Label>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
                  <Briefcase className="h-4 w-4" /> Profissional
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldInput label="Área desejada" value={d.area_atuacao_desejada ?? ""} onChange={(v) => updateField("area_atuacao_desejada", v)} disabled={current.status !== "pending"} error={errs.area_atuacao_desejada} />
                  <FieldInput label="Situação atual" value={d.situacao_atual ?? ""} onChange={(v) => updateField("situacao_atual", v)} disabled={current.status !== "pending"} error={errs.situacao_atual} />
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <CheckList
                    label="Horários que pode trabalhar"
                    options={[
                      { v: "manha", l: "Manhã" },
                      { v: "tarde", l: "Tarde" },
                      { v: "noite", l: "Noite" },
                      { v: "comercial", l: "Comercial" },
                      { v: "integral", l: "Integral" },
                    ]}
                    values={d.horarios_preferidos ?? (d.horario_preferido ? [d.horario_preferido] : [])}
                    onChange={(vals) => updateField("horarios_preferidos", vals)}
                    disabled={current.status !== "pending"}
                  />
                  <CheckList
                    label="Canais de contato preferidos"
                    options={[
                      { v: "whatsapp", l: "WhatsApp" },
                      { v: "email", l: "Email" },
                      { v: "telefone", l: "Telefone" },
                      { v: "sms", l: "SMS" },
                    ]}
                    values={d.canais_preferidos ?? (d.canal_preferido ? [d.canal_preferido] : [])}
                    onChange={(vals) => updateField("canais_preferidos", vals)}
                    disabled={current.status !== "pending"}
                  />
                </div>
                <div className="mt-3">
                  <Label className="text-xs text-muted-foreground">Experiência profissional (texto completo)</Label>
                  <textarea
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm min-h-[220px] font-mono"
                    value={d.experiencia_profissional ?? ""}
                    onChange={(e) => updateField("experiencia_profissional", e.target.value)}
                    disabled={current.status !== "pending"}
                  />
                  {errs.experiencia_profissional && <p className="text-xs text-destructive mt-1">{errs.experiencia_profissional}</p>}
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={d.quer_empreender ?? false}
                      onChange={(e) => updateField("quer_empreender", e.target.checked)}
                      className="rounded"
                      disabled={current.status !== "pending"}
                    />
                    <Label className="text-sm">Quer empreender</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={d.tem_mei ?? false}
                      onChange={(e) => updateField("tem_mei", e.target.checked)}
                      className="rounded"
                      disabled={current.status !== "pending"}
                    />
                    <Label className="text-sm">Possui MEI</Label>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold mb-2">Skills</h3>
                <div className="flex flex-wrap gap-1.5">
                  {d.skills?.length ? (
                    d.skills.map((s, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {s}
                        {current.status === "pending" && (
                          <button
                            className="ml-1 hover:text-destructive"
                            onClick={() => updateField("skills", d.skills!.filter((_, j) => j !== i))}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Nenhuma skill identificada</p>
                  )}
                </div>
                {current.status === "pending" && (
                  <div className="mt-2 flex gap-2">
                    <Input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      placeholder="Adicionar skill (Enter)"
                      className="h-8 text-sm"
                    />
                    <Button type="button" size="sm" variant="outline" onClick={addSkill}>
                      Adicionar
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={d.is_pcd ?? false}
                  onChange={(e) => updateField("is_pcd", e.target.checked)}
                  className="rounded"
                  disabled={current.status !== "pending"}
                />
                <Label className="text-sm">Pessoa com deficiência (PCD)</Label>
              </div>
            </div>
          </ScrollArea>

          {current.status === "pending" && (
            <div className="mt-4 flex gap-2 flex-wrap">
              {hasDuplicate ? (
                <>
                  <Button onClick={handleMerge} disabled={saving || bulkSaving} size="sm" className="flex-1">
                    {saving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}
                    Atualizar existente
                  </Button>
                  <Button onClick={handleSaveNew} disabled={saving || bulkSaving} size="sm" variant="outline" className="flex-1">
                    Criar novo
                  </Button>
                </>
              ) : (
                <Button onClick={handleSaveNew} disabled={saving || bulkSaving} size="sm" className="flex-1">
                  {saving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="mr-1 h-3.5 w-3.5" />}
                  Salvar candidato
                </Button>
              )}
              <Button onClick={handleSkip} variant="ghost" size="sm" disabled={saving || bulkSaving}>
                Pular
              </Button>
            </div>
          )}

          {pendingCount > 0 && (
            <div className="mt-3 pt-3 border-t">
              <Button
                onClick={handleAcceptAll}
                disabled={saving || bulkSaving}
                size="sm"
                variant="secondary"
                className="w-full"
              >
                {bulkSaving ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
                )}
                Aceitar e cadastrar todos ({pendingCount} pendente{pendingCount > 1 ? "s" : ""})
              </Button>
              <p className="text-[11px] text-muted-foreground text-center mt-1.5">
                Cadastra novos e atualiza duplicados em lote. Itens com erro de validação ficam para revisão individual.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return null;
}

function FieldInput({
  label,
  value,
  onChange,
  icon,
  disabled,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="relative mt-1">
        {icon && (
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
            {icon}
          </div>
        )}
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${icon ? "pl-8" : ""} ${error ? "border-destructive focus-visible:ring-destructive" : ""}`}
          disabled={disabled}
        />
      </div>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

function CheckList({
  label,
  options,
  values,
  onChange,
  disabled,
}: {
  label: string;
  options: { v: string; l: string }[];
  values: string[];
  onChange: (vals: string[]) => void;
  disabled?: boolean;
}) {
  const toggle = (v: string) => {
    if (values.includes(v)) onChange(values.filter((x) => x !== v));
    else onChange([...values, v]);
  };
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1.5">
        {options.map((opt) => (
          <label key={opt.v} className="flex items-center gap-1.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={values.includes(opt.v)}
              onChange={() => toggle(opt.v)}
              disabled={disabled}
              className="rounded"
            />
            {opt.l}
          </label>
        ))}
      </div>
    </div>
  );
}
