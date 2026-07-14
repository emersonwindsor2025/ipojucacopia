import { z } from "zod";

/** Converte strings vazias em null antes da validação. */
const emptyToNull = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? null : v;

const nullableStr = (max: number, label: string) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(max, `${label} deve ter no máximo ${max} caracteres`)
      .nullable()
      .optional(),
  );

const nullableEnum = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
  z.preprocess(
    emptyToNull,
    z
      .enum(values as unknown as [string, ...string[]], {
        errorMap: () => ({ message: `${label} inválido` }),
      })
      .nullable()
      .optional(),
  );

const dateBR = z.preprocess(
  emptyToNull,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD")
    .refine((s) => {
      const d = new Date(s + "T00:00:00");
      if (Number.isNaN(d.getTime())) return false;
      const year = d.getUTCFullYear();
      const today = new Date();
      return year >= 1900 && d.getTime() <= today.getTime();
    }, "Data de nascimento inválida")
    .nullable()
    .optional(),
);

const telefone = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .regex(/^[0-9+()\-.\s]{8,20}$/, "Telefone deve conter 8 a 20 dígitos/símbolos válidos")
    .nullable()
    .optional(),
);

const email = z.preprocess(
  emptyToNull,
  z.string().trim().email("Email inválido").max(255, "Email muito longo").nullable().optional(),
);

/** CPF: 11 dígitos, obrigatório. Aceita máscara e remove tudo que não é dígito. */
const cpfRequired = z.preprocess(
  (v) => (typeof v === "string" ? v.replace(/\D/g, "") : v),
  z
    .string({ required_error: "CPF é obrigatório" })
    .regex(/^\d{11}$/, "CPF deve ter 11 dígitos"),
);

/** UF: 2 letras. Opcional. */
const uf = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toUpperCase() : v),
  z
    .string()
    .regex(/^[A-Z]{2}$/, "UF deve ter 2 letras (ex.: PE)")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
);

const SEXO = ["masculino", "feminino"] as const;
const ESCOLARIDADE = [
  "fundamental",
  "medio",
  "tecnico",
  "superior_incompleto",
  "superior_completo",
  "pos_graduacao",
  "mestrado",
  "doutorado",
] as const;
const SITUACAO = [
  "desempregado",
  "empregado_buscando",
  "empregado",
  "estudante",
  "empreendedor",
] as const;
const CNH = ["A", "B", "AB", "AD", "C", "D", "E", "ACC"] as const;
const HORARIO = ["manha", "tarde", "noite", "comercial", "integral"] as const;
const CANAL = ["whatsapp", "email", "telefone", "sms"] as const;

export const candidatoSchema = z.object({
  nome_completo: z
    .string()
    .trim()
    .min(2, "Nome completo é obrigatório (mínimo 2 caracteres)")
    .max(150, "Nome completo deve ter no máximo 150 caracteres"),
  como_chamar: nullableStr(80, "Como chamar"),
  cpf: cpfRequired,
  email,
  telefone,
  telefone_secundario: telefone,
  data_nascimento: dateBR,
  sexo: nullableEnum(SEXO, "Sexo"),
  endereco: z
    .preprocess(
      emptyToNull,
      z
        .string({ required_error: "Logradouro é obrigatório para georreferenciamento" })
        .trim()
        .min(3, "Informe o logradouro (rua/avenida)")
        .max(500, "Logradouro deve ter no máximo 500 caracteres"),
    ),
  numero: nullableStr(20, "Número"),
  complemento: nullableStr(120, "Complemento"),
  bairro: z.preprocess(
    emptyToNull,
    z
      .string({ required_error: "Bairro é obrigatório para georreferenciamento" })
      .trim()
      .min(2, "Informe o bairro")
      .max(120, "Bairro deve ter no máximo 120 caracteres"),
  ),
  cidade: z.preprocess(
    emptyToNull,
    z
      .string({ required_error: "Cidade é obrigatória para georreferenciamento" })
      .trim()
      .min(2, "Informe a cidade")
      .max(120, "Cidade deve ter no máximo 120 caracteres"),
  ),
  estado: uf,
  cep: nullableStr(15, "CEP"),
  escolaridade: nullableEnum(ESCOLARIDADE, "Escolaridade"),
  cursos_tecnicos: nullableStr(2000, "Cursos técnicos"),
  experiencia_profissional: nullableStr(10000, "Experiência profissional"),
  area_atuacao_desejada: nullableStr(200, "Área de atuação"),
  skills: z
    .array(z.string().trim().min(1).max(80, "Cada skill deve ter no máximo 80 caracteres"))
    .optional()
    .default([]),
  idioma: nullableStr(200, "Idioma"),
  cnh: nullableEnum(CNH, "CNH"),
  situacao_atual: nullableEnum(SITUACAO, "Situação atual"),
  is_pcd: z.boolean().optional().default(false),
  curso_desejado: nullableStr(200, "Curso desejado"),
  interesse_curso: z.boolean().optional().default(false),
  quer_empreender: z.boolean().optional().default(false),
  tem_mei: z.boolean().optional().default(false),
  horario_preferido: nullableEnum(HORARIO, "Horário preferido"),
  canal_preferido: nullableEnum(CANAL, "Canal preferido"),
  horarios_preferidos: z.array(z.enum(HORARIO as unknown as [string, ...string[]])).optional().default([]),
  canais_preferidos: z.array(z.enum(CANAL as unknown as [string, ...string[]])).optional().default([]),
});

export type CandidatoValidado = z.infer<typeof candidatoSchema>;

export type FieldErrors = Partial<Record<keyof CandidatoValidado, string>>;

export function validarCandidato(data: unknown): {
  ok: boolean;
  data?: CandidatoValidado;
  errors?: FieldErrors;
} {
  const result = candidatoSchema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  const flat = result.error.flatten().fieldErrors;
  const errors: FieldErrors = {};
  for (const [key, msgs] of Object.entries(flat)) {
    if (msgs && msgs.length) errors[key as keyof CandidatoValidado] = msgs[0];
  }
  return { ok: false, errors };
}