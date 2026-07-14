/**
 * Catálogo compartilhado de Arquétipos Comportamentais de Vaga.
 * Usado pelo wizard NovaVagaDialog e pelo dossiê VagaPerfilamentoPanel.
 * Pesos DISC e Big Five na escala 1-5.
 */

export type DISCKey = "d" | "i" | "s" | "c";
export type Big5Key =
  | "peso_extroversao"
  | "peso_agradabilidade"
  | "peso_consciencia"
  | "peso_neuroticismo"
  | "peso_abertura";

export interface ArquetipoBase {
  key: string;
  label: string;
  icon: string;
  desc: string;
  exemplo?: string;
  disc: Record<DISCKey, number>;
  big5: Record<Big5Key, number>;
}

export const ARQUETIPOS: ArquetipoBase[] = [
  {
    key: "executor",
    label: "Executor",
    icon: "🎯",
    desc: "Orientado a resultados, decide rápido, foco em entregar.",
    exemplo: "Supervisor de produção, líder de obra, gerente comercial",
    disc: { d: 5, i: 2, s: 2, c: 3 },
    big5: { peso_extroversao: 4, peso_agradabilidade: 2, peso_consciencia: 4, peso_neuroticismo: 2, peso_abertura: 3 },
  },
  {
    key: "comunicador",
    label: "Comunicador",
    icon: "🗣️",
    desc: "Sociável, entusiasmado, persuasivo e motiva pessoas.",
    exemplo: "Vendedor, recepcionista, atendente, promotor",
    disc: { d: 2, i: 5, s: 3, c: 1 },
    big5: { peso_extroversao: 5, peso_agradabilidade: 4, peso_consciencia: 3, peso_neuroticismo: 2, peso_abertura: 4 },
  },
  {
    key: "planejador",
    label: "Planejador",
    icon: "📋",
    desc: "Estável, paciente, confiável; gosta de rotina previsível.",
    exemplo: "Auxiliar administrativo, assistente financeiro, almoxarife",
    disc: { d: 1, i: 3, s: 5, c: 3 },
    big5: { peso_extroversao: 3, peso_agradabilidade: 4, peso_consciencia: 5, peso_neuroticismo: 2, peso_abertura: 3 },
  },
  {
    key: "analista",
    label: "Analista",
    icon: "🔍",
    desc: "Detalhista, metódico, focado em qualidade e dados.",
    exemplo: "Analista de qualidade, contador, técnico de laboratório",
    disc: { d: 2, i: 1, s: 3, c: 5 },
    big5: { peso_extroversao: 2, peso_agradabilidade: 3, peso_consciencia: 5, peso_neuroticismo: 3, peso_abertura: 4 },
  },
  {
    key: "negociador",
    label: "Negociador",
    icon: "🤝",
    desc: "Equilibra firmeza e relacionamento para fechar acordos.",
    exemplo: "Consultor comercial, comprador, gerente de contas",
    disc: { d: 4, i: 4, s: 2, c: 3 },
    big5: { peso_extroversao: 5, peso_agradabilidade: 4, peso_consciencia: 4, peso_neuroticismo: 2, peso_abertura: 4 },
  },
  {
    key: "mentor",
    label: "Mentor",
    icon: "🧑‍🏫",
    desc: "Desenvolve pessoas, ensina, escuta e cuida da equipe.",
    exemplo: "Coordenador pedagógico, líder de treinamento, RH",
    disc: { d: 2, i: 4, s: 5, c: 3 },
    big5: { peso_extroversao: 4, peso_agradabilidade: 5, peso_consciencia: 4, peso_neuroticismo: 2, peso_abertura: 4 },
  },
  {
    key: "inovador",
    label: "Inovador",
    icon: "💡",
    desc: "Cria soluções novas, gosta de experimentar e mudar.",
    exemplo: "Designer, desenvolvedor, marketing criativo",
    disc: { d: 3, i: 4, s: 1, c: 3 },
    big5: { peso_extroversao: 4, peso_agradabilidade: 3, peso_consciencia: 3, peso_neuroticismo: 2, peso_abertura: 5 },
  },
  {
    key: "operacional",
    label: "Operacional",
    icon: "🔧",
    desc: "Mão na massa, segue procedimento, resiliente ao esforço físico.",
    exemplo: "Operador de máquina, ajudante de produção, pedreiro",
    disc: { d: 3, i: 1, s: 4, c: 4 },
    big5: { peso_extroversao: 2, peso_agradabilidade: 4, peso_consciencia: 5, peso_neuroticismo: 2, peso_abertura: 2 },
  },
  {
    key: "cuidador",
    label: "Cuidador",
    icon: "❤️",
    desc: "Atendimento humano, empatia, paciência com o outro.",
    exemplo: "Cuidador, técnico de enfermagem, monitor escolar",
    disc: { d: 1, i: 3, s: 5, c: 3 },
    big5: { peso_extroversao: 3, peso_agradabilidade: 5, peso_consciencia: 4, peso_neuroticismo: 3, peso_abertura: 3 },
  },
  {
    key: "estrategista",
    label: "Estrategista",
    icon: "♟️",
    desc: "Visão de longo prazo, conecta partes, decide com dados.",
    exemplo: "Gerente, planejamento, controladoria, diretor",
    disc: { d: 4, i: 3, s: 2, c: 4 },
    big5: { peso_extroversao: 4, peso_agradabilidade: 3, peso_consciencia: 5, peso_neuroticismo: 2, peso_abertura: 5 },
  },
  {
    key: "especialista",
    label: "Especialista",
    icon: "🎓",
    desc: "Domínio técnico profundo numa área específica.",
    exemplo: "Engenheiro, mecânico especializado, soldador NR",
    disc: { d: 2, i: 2, s: 3, c: 5 },
    big5: { peso_extroversao: 2, peso_agradabilidade: 3, peso_consciencia: 5, peso_neuroticismo: 2, peso_abertura: 4 },
  },
  {
    key: "empreendedor",
    label: "Empreendedor",
    icon: "🚀",
    desc: "Iniciativa, autonomia, tolera risco e ambiguidade.",
    exemplo: "MEI, autônomo, vendedor porta a porta, líder de célula",
    disc: { d: 5, i: 4, s: 2, c: 2 },
    big5: { peso_extroversao: 5, peso_agradabilidade: 3, peso_consciencia: 4, peso_neuroticismo: 2, peso_abertura: 5 },
  },
];

export const DISC_LABELS: Record<DISCKey, string> = {
  d: "Dominância",
  i: "Influência",
  s: "Estabilidade",
  c: "Conformidade",
};

export const BIG5_LABELS: Record<Big5Key, string> = {
  peso_extroversao: "Extroversão",
  peso_agradabilidade: "Agradabilidade",
  peso_consciencia: "Consciência",
  peso_neuroticismo: "Neuroticismo",
  peso_abertura: "Abertura",
};

export const DISC_TOOLTIPS: Record<DISCKey, string> = {
  d: "Quão direto, assertivo e focado em resultado o profissional precisa ser.",
  i: "Quão sociável, persuasivo e energético no contato com pessoas.",
  s: "Quão paciente, consistente e tolerante à rotina/repetição.",
  c: "Quão rigoroso com regras, procedimentos e atenção a detalhes.",
};

export const BIG5_TOOLTIPS: Record<Big5Key, string> = {
  peso_extroversao: "Energia social, iniciativa para falar e liderar grupos.",
  peso_agradabilidade: "Empatia, cooperação e disposição a ajudar.",
  peso_consciencia: "Organização, disciplina e cumprimento de prazos.",
  peso_neuroticismo: "Reatividade a estresse. Maior = mais sensível à pressão.",
  peso_abertura: "Curiosidade, criatividade e abertura ao novo.",
};

export function getArquetipo(key: string): ArquetipoBase {
  return ARQUETIPOS.find((a) => a.key === key) || ARQUETIPOS[0];
}

export interface RespostasSituacionais {
  trabalhoEquipe: string;
  ritmo: string;
  lideranca: boolean;
  imprevistos: string;
  publicoExterno: boolean;
  atencaoDetalhe: string;
}

export interface PesosComportamentais {
  peso_d: number;
  peso_i: number;
  peso_s: number;
  peso_c: number;
  peso_extroversao: number;
  peso_agradabilidade: number;
  peso_consciencia: number;
  peso_neuroticismo: number;
  peso_abertura: number;
}

const clamp = (v: number) => Math.max(1, Math.min(5, Math.round(v)));

/** Aplica ajustes situacionais sobre os pesos base do arquétipo. */
export function calcularPesosComportamentais(
  arq: string,
  respostas: RespostasSituacionais,
): PesosComportamentais {
  const base = getArquetipo(arq);
  let peso_d = base.disc.d, peso_i = base.disc.i, peso_s = base.disc.s, peso_c = base.disc.c;
  let peso_extroversao = base.big5.peso_extroversao;
  let peso_agradabilidade = base.big5.peso_agradabilidade;
  let peso_consciencia = base.big5.peso_consciencia;
  let peso_neuroticismo = base.big5.peso_neuroticismo;
  let peso_abertura = base.big5.peso_abertura;

  if (respostas.trabalhoEquipe === "equipe") { peso_extroversao += 1; peso_agradabilidade += 1; }
  else if (respostas.trabalhoEquipe === "individual") { peso_agradabilidade -= 1; }

  if (respostas.ritmo === "acelerado") { peso_consciencia += 1; peso_neuroticismo = Math.max(1, peso_neuroticismo - 1); peso_d += 1; }
  else if (respostas.ritmo === "metodico") { peso_consciencia += 1; peso_s += 1; }

  if (respostas.lideranca) { peso_extroversao += 1; peso_d += 1; }
  if (respostas.imprevistos === "frequente") { peso_abertura += 1; peso_s = Math.max(1, peso_s - 1); }
  if (respostas.publicoExterno) { peso_extroversao += 1; peso_i += 1; }
  if (respostas.atencaoDetalhe === "alta") { peso_consciencia += 1; peso_c += 1; }

  return {
    peso_d: clamp(peso_d),
    peso_i: clamp(peso_i),
    peso_s: clamp(peso_s),
    peso_c: clamp(peso_c),
    peso_extroversao: clamp(peso_extroversao),
    peso_agradabilidade: clamp(peso_agradabilidade),
    peso_consciencia: clamp(peso_consciencia),
    peso_neuroticismo: clamp(peso_neuroticismo),
    peso_abertura: clamp(peso_abertura),
  };
}

export function pesosDoArquetipo(arq: string): PesosComportamentais {
  const a = getArquetipo(arq);
  return {
    peso_d: a.disc.d, peso_i: a.disc.i, peso_s: a.disc.s, peso_c: a.disc.c,
    ...a.big5,
  };
}