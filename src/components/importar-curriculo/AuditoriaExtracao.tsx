import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertTriangle, Pencil, Info, ChevronDown, ChevronUp, ClipboardCheck } from "lucide-react";

type Original = Record<string, unknown>;
type Edited = Record<string, unknown>;

interface FieldDef {
  key: string;
  label: string;
  required?: boolean;
  group: "Identificação" | "Endereço" | "Contato" | "Perfil";
}

const FIELDS: FieldDef[] = [
  { key: "nome_completo", label: "Nome completo", required: true, group: "Identificação" },
  { key: "cpf", label: "CPF", required: true, group: "Identificação" },
  { key: "data_nascimento", label: "Data de nascimento", group: "Identificação" },
  { key: "sexo", label: "Sexo", group: "Identificação" },
  { key: "email", label: "Email", group: "Contato" },
  { key: "telefone", label: "Telefone", group: "Contato" },
  { key: "endereco", label: "Logradouro", required: true, group: "Endereço" },
  { key: "numero", label: "Número", group: "Endereço" },
  { key: "complemento", label: "Complemento", group: "Endereço" },
  { key: "bairro", label: "Bairro", required: true, group: "Endereço" },
  { key: "cidade", label: "Cidade", required: true, group: "Endereço" },
  { key: "estado", label: "UF", group: "Endereço" },
  { key: "cep", label: "CEP", group: "Endereço" },
  { key: "escolaridade", label: "Escolaridade", group: "Perfil" },
  { key: "experiencia_profissional", label: "Experiência", group: "Perfil" },
  { key: "area_atuacao_desejada", label: "Área desejada", group: "Perfil" },
];

type Status = "extracted" | "edited" | "missing_required" | "empty";

function isEmpty(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

function classify(orig: unknown, edited: unknown, required: boolean): Status {
  const origEmpty = isEmpty(orig);
  const editEmpty = isEmpty(edited);
  if (editEmpty) return required ? "missing_required" : "empty";
  if (origEmpty) return "edited"; // preenchido manualmente
  const a = typeof orig === "string" ? orig.trim() : orig;
  const b = typeof edited === "string" ? edited.trim() : edited;
  if (String(a) !== String(b)) return "edited";
  return "extracted";
}

const STATUS_META: Record<Status, { label: string; icon: any; className: string }> = {
  extracted: { label: "Extraído do PDF", icon: CheckCircle2, className: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20" },
  edited: { label: "Editado / preenchido", icon: Pencil, className: "text-primary bg-primary/10 border-primary/20" },
  missing_required: { label: "Requer confirmação", icon: AlertTriangle, className: "text-destructive bg-destructive/10 border-destructive/20" },
  empty: { label: "Não informado", icon: Info, className: "text-muted-foreground bg-muted border-muted-foreground/20" },
};

interface Props {
  original: Original;
  edited: Edited;
}

export function AuditoriaExtracao({ original, edited }: Props) {
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      FIELDS.map((f) => ({
        ...f,
        status: classify(original?.[f.key], edited?.[f.key], !!f.required),
        origValue: original?.[f.key],
        editValue: edited?.[f.key],
      })),
    [original, edited],
  );

  const counts = useMemo(() => {
    const c: Record<Status, number> = { extracted: 0, edited: 0, missing_required: 0, empty: 0 };
    for (const r of rows) c[r.status]++;
    return c;
  }, [rows]);

  const total = rows.length;
  const okCount = counts.extracted + counts.edited;
  const pctExtracted = Math.round((counts.extracted / total) * 100);

  const grouped = useMemo(() => {
    const g: Record<string, typeof rows> = {};
    for (const r of rows) {
      (g[r.group] ??= []).push(r);
    }
    return g;
  }, [rows]);

  const hasCritical = counts.missing_required > 0;

  return (
    <div className={`mb-4 rounded-md border ${hasCritical ? "border-destructive/30 bg-destructive/5" : "border-border bg-muted/30"}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 p-3 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className={`h-4 w-4 shrink-0 ${hasCritical ? "text-destructive" : "text-primary"}`} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              Auditoria da extração {" "}
              <span className="text-muted-foreground font-normal">
                — {okCount}/{total} preenchidos ({pctExtracted}% do PDF)
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3 mr-1" /> {counts.extracted} PDF
              </Badge>
              <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                <Pencil className="h-3 w-3 mr-1" /> {counts.edited} editados
              </Badge>
              {counts.missing_required > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  <AlertTriangle className="h-3 w-3 mr-1" /> {counts.missing_required} requer confirmação
                </Badge>
              )}
              {counts.empty > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  <Info className="h-3 w-3 mr-1" /> {counts.empty} vazios
                </Badge>
              )}
            </div>
          </div>
        </div>
        <Button size="sm" variant="ghost" asChild>
          <span>{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</span>
        </Button>
      </button>

      {open && (
        <div className="border-t px-3 py-2 space-y-3">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                {group}
              </p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {items.map((r) => {
                  const meta = STATUS_META[r.status];
                  const Icon = meta.icon;
                  const shown =
                    r.status === "edited"
                      ? String(r.editValue ?? "")
                      : r.status === "extracted"
                      ? String(r.origValue ?? "")
                      : "";
                  return (
                    <li
                      key={r.key}
                      className={`flex items-start gap-2 rounded border px-2 py-1.5 text-xs ${meta.className}`}
                    >
                      <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-medium">{r.label}</span>
                          {r.required && <span className="text-destructive">*</span>}
                        </div>
                        <div className="text-[11px] opacity-80">{meta.label}</div>
                        {shown && (
                          <div className="text-[11px] truncate mt-0.5 font-mono">
                            {shown.length > 60 ? shown.slice(0, 60) + "…" : shown}
                          </div>
                        )}
                        {r.status === "edited" && !isEmpty(r.origValue) && (
                          <div className="text-[10px] opacity-70 truncate">
                            PDF: {String(r.origValue).slice(0, 40)}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground pt-1 border-t">
            Campos marcados com * são obrigatórios. Endereço detalhado é usado para georreferenciamento.
          </p>
        </div>
      )}
    </div>
  );
}