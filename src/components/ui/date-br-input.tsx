import * as React from "react";
import { Input } from "@/components/ui/input";

/** Converte ISO (YYYY-MM-DD) para BR (DD/MM/YYYY). */
function isoToBr(iso: string): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/** Converte BR (DD/MM/YYYY) para ISO (YYYY-MM-DD); retorna "" se incompleto/inválido. */
function brToIso(br: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!m) return "";
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yyyy = parseInt(m[3], 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 1900) return "";
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** Aplica máscara DD/MM/YYYY enquanto o usuário digita. */
function maskBr(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 8);
  const p1 = digits.slice(0, 2);
  const p2 = digits.slice(2, 4);
  const p3 = digits.slice(4, 8);
  let out = p1;
  if (digits.length >= 3) out += "/" + p2;
  if (digits.length >= 5) out += "/" + p3;
  return out;
}

export interface DateBRInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  /** Valor em ISO (YYYY-MM-DD) ou vazio. */
  value: string;
  /** Recebe ISO (YYYY-MM-DD) ou "" se ainda incompleto/ inválido. */
  onChange: (iso: string) => void;
}

/**
 * Input de data no formato brasileiro DD/MM/AAAA.
 * Armazena/expoe valor sempre em ISO (YYYY-MM-DD) para compatibilidade com o banco.
 */
export const DateBRInput = React.forwardRef<HTMLInputElement, DateBRInputProps>(
  ({ value, onChange, placeholder = "DD/MM/AAAA", inputMode = "numeric", ...rest }, ref) => {
    const [display, setDisplay] = React.useState<string>(isoToBr(value));

    React.useEffect(() => {
      // Sincroniza quando o valor externo muda e não corresponde ao display atual.
      const iso = brToIso(display);
      if (iso !== value) setDisplay(isoToBr(value));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    return (
      <Input
        ref={ref}
        type="text"
        inputMode={inputMode}
        placeholder={placeholder}
        value={display}
        maxLength={10}
        onChange={(e) => {
          const masked = maskBr(e.target.value);
          setDisplay(masked);
          onChange(brToIso(masked));
        }}
        {...rest}
      />
    );
  },
);
DateBRInput.displayName = "DateBRInput";
