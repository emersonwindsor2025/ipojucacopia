import { supabase } from "@/integrations/supabase/client";

export type CandidatoCbo = { codigo: string; titulo: string };

/**
 * Retorna os CBOs confirmados do candidato (até 3), ordenados por prioridade.
 */
export async function loadCandidatoCbos(candidatoId: string): Promise<CandidatoCbo[]> {
  const { data, error } = await supabase
    .from("candidato_cbo_sugestoes")
    .select("cbo_codigo, cbo_titulo, prioridade")
    .eq("candidato_id", candidatoId)
    .eq("status", "confirmado")
    .order("prioridade", { ascending: true });
  if (error) throw error;
  return (data || []).map((r: any) => ({ codigo: r.cbo_codigo, titulo: r.cbo_titulo || "" }));
}

/**
 * Grava os CBOs confirmados do candidato (até 3). O primeiro é o principal (prioridade=1)
 * e é sincronizado automaticamente com `candidatos.cbo_codigo` por trigger no banco.
 *
 * Estratégia: remove as linhas confirmadas anteriores e insere as novas. Sugestões
 * pendentes/rejeitadas geradas pela IA não são apagadas.
 */
export async function syncCandidatoCbos(candidatoId: string, cbos: CandidatoCbo[]): Promise<void> {
  const validos = (cbos || [])
    .filter((c) => c && c.codigo && c.codigo.trim())
    .slice(0, 3);

  // Remove confirmados antigos
  const { error: eDel } = await supabase
    .from("candidato_cbo_sugestoes")
    .delete()
    .eq("candidato_id", candidatoId)
    .eq("status", "confirmado");
  if (eDel) throw eDel;

  if (!validos.length) return;

  const rows = validos.map((c, i) => ({
    candidato_id: candidatoId,
    cbo_codigo: c.codigo,
    cbo_titulo: c.titulo || "",
    prioridade: i + 1,
    status: "confirmado",
    origem_campos: "manual",
    confianca: "alta",
    justificativa: "Selecionado manualmente",
  }));

  const { error: eIns } = await supabase.from("candidato_cbo_sugestoes").insert(rows as any);
  if (eIns) throw eIns;
}