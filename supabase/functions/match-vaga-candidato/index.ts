import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Haversine
function distKm(lat1?: number | null, lon1?: number | null, lat2?: number | null, lon2?: number | null) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function normEsc(s?: string | null): number {
  if (!s) return 0;
  const map: Record<string, number> = {
    "fundamental incompleto": 1, "fundamental completo": 2,
    "médio incompleto": 3, "medio incompleto": 3,
    "médio completo": 4, "medio completo": 4,
    "técnico": 5, "tecnico": 5,
    "superior incompleto": 6, "superior completo": 7, "pós-graduação": 8, "pos-graduacao": 8,
  };
  return map[s.toLowerCase().trim()] ?? 0;
}

function calcTecnico(vetores: any, candidato: any): { score: number; alertas: string[]; faltas: string[]; ganhos: string[] } {
  const elim: string[] = vetores?.eliminatorios || [];
  const dese: string[] = vetores?.desejaveis || [];
  const skillsCand: string[] = (candidato.skills || []).map((s: string) => s.toLowerCase());
  const cursosCand: string[] = (candidato.curso_desejado ? [candidato.curso_desejado] : []).concat(candidato.cursos_tecnicos ? [candidato.cursos_tecnicos] : []).map(s => s.toLowerCase());
  const all = [...skillsCand, ...cursosCand, (candidato.experiencia_profissional || "").toLowerCase()].join(" | ");

  const alertas: string[] = [];
  const faltas: string[] = [];
  const ganhos: string[] = [];
  let atendidos = 0;
  for (const e of elim) {
    if (all.includes(e.toLowerCase())) atendidos++; else { faltas.push(e); alertas.push(`nao_atende_eliminatorio: ${e}`); }
  }
  let bonusDes = 0;
  for (const d of dese) {
    if (all.includes(d.toLowerCase())) { bonusDes++; ganhos.push(d); }
  }

  const baseElim = elim.length ? (atendidos / elim.length) * 70 : 50;
  const bonus = dese.length ? (bonusDes / dese.length) * 30 : 30;
  const score = Math.round(Math.max(0, Math.min(100, baseElim + bonus)));
  return { score, alertas, faltas, ganhos };
}

function calcComportamental(vagaPerfil: any, candPerfil: any): { score: number } {
  if (!candPerfil) return { score: 0 };
  const alvoDisc = (vagaPerfil?.disc_dominante || "").toLowerCase();
  const candPrim = (candPerfil.perfil_primario || "").toLowerCase();
  const candSec = (candPerfil.perfil_secundario || "").toLowerCase();
  let discFit = 50;
  if (alvoDisc && candPrim) {
    if (candPrim.includes(alvoDisc) || alvoDisc.includes(candPrim)) discFit = 100;
    else if (candSec && (candSec.includes(alvoDisc) || alvoDisc.includes(candSec))) discFit = 75;
    else discFit = 35;
  }

  const b5alvo = vagaPerfil?.big_five_alvo || {};
  const dims = [
    ["abertura", candPerfil.bf_abertura],
    ["conscienciosidade", candPerfil.bf_consciencia],
    ["extroversao", candPerfil.bf_extroversao],
    ["amabilidade", candPerfil.bf_agradabilidade],
    ["estabilidade_emocional", 100 - Number(candPerfil.bf_neuroticismo || 50)],
  ] as const;
  let acc = 0, n = 0;
  for (const [k, v] of dims) {
    const alvo = Number(b5alvo[k] ?? 50);
    const dist = Math.abs(Number(v ?? 50) - alvo);
    acc += 100 - dist; n++;
  }
  const b5Fit = n ? acc / n : 50;
  return { score: Math.round(discFit * 0.5 + b5Fit * 0.5) };
}

function calcTerritorial(distancia: number | null, raioPrioritario: number): { score: number; dist: number | null } {
  if (distancia == null) return { score: 50, dist: null };
  if (distancia <= raioPrioritario) return { score: 100, dist: distancia };
  if (distancia <= raioPrioritario * 2) return { score: 70, dist: distancia };
  if (distancia <= raioPrioritario * 4) return { score: 40, dist: distancia };
  return { score: 15, dist: distancia };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Usuário não autenticado" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const schema = z.object({
      vaga_id: z.string().uuid(),
      candidato_ids: z.array(z.string().uuid()).optional(),
      pesos_override: z.object({ tecnico: z.number(), comportamental: z.number(), territorial: z.number() }).optional(),
      gerar_explicacao: z.boolean().optional(),
    });
    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Payload inválido", details: parsed.error.flatten() }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const { vaga_id, candidato_ids, pesos_override, gerar_explicacao } = parsed.data;

    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const isStaff = (roles || []).some((r: any) => r.role === "secretaria" || r.role === "admin");

    const { data: vaga } = await supabase.from("vagas").select("*, empresas(id, user_id)").eq("id", vaga_id).maybeSingle();
    if (!vaga) {
      return new Response(JSON.stringify({ error: "Vaga não encontrada" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const isOwner = (vaga.empresas as any)?.user_id === user.id;
    if (!isStaff && !isOwner) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let vagaLat = vaga.latitude ? Number(vaga.latitude) : null;
    let vagaLon = vaga.longitude ? Number(vaga.longitude) : null;
    if (vagaLat == null || vagaLon == null) {
      const { data: loc } = await supabase.from("empresa_localizacao").select("latitude, longitude").eq("empresa_id", (vaga.empresas as any).id).maybeSingle();
      vagaLat = loc?.latitude ? Number(loc.latitude) : null;
      vagaLon = loc?.longitude ? Number(loc.longitude) : null;
    }

    const vetores = vaga.vetores_match || { eliminatorios: [], desejaveis: [], raio_prioritario_km: 15, pesos_sugeridos: { tecnico: 0.5, comportamental: 0.3, territorial: 0.2 } };
    const perfilAlvo = vaga.perfil_alvo_inferido || {};
    // Prioridade: override > pesos_match (escala 0-100 editada pela secretaria) > vetores.pesos_sugeridos (escala 0-1 da IA) > default
    let pesos: any = pesos_override;
    if (!pesos && (vaga as any).pesos_match) {
      const pm = (vaga as any).pesos_match;
      const soma = Number(pm.tecnico || 0) + Number(pm.comportamental || 0) + Number(pm.territorial || 0);
      if (soma > 0) {
        pesos = {
          tecnico: Number(pm.tecnico || 0) / soma,
          comportamental: Number(pm.comportamental || 0) / soma,
          territorial: Number(pm.territorial || 0) / soma,
        };
      }
    }
    if (!pesos) pesos = vetores.pesos_sugeridos || { tecnico: 0.5, comportamental: 0.3, territorial: 0.2 };
    const raio = Number(vetores.raio_prioritario_km || 15);

    // Load candidates — empresa owners (não-staff) só podem rankear candidatos que
    // se candidataram à sua vaga, evitando exfiltração de PII em massa.
    let allowedIds: string[] | null = candidato_ids?.length ? candidato_ids : null;
    if (!isStaff) {
      const { data: cands } = await supabase
        .from("candidaturas")
        .select("candidato_id")
        .eq("vaga_id", vaga_id);
      const applied = (cands || []).map((c: any) => c.candidato_id);
      if (allowedIds) allowedIds = allowedIds.filter((id) => applied.includes(id));
      else allowedIds = applied;
      if (!allowedIds.length) {
        return new Response(JSON.stringify({ vaga_id, total: 0, resultados: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }
    let candQuery = supabase.from("candidatos").select("id, nome_completo, latitude, longitude, skills, curso_desejado, cursos_tecnicos, experiencia_profissional, escolaridade").eq("status", "ativo");
    if (allowedIds?.length) candQuery = candQuery.in("id", allowedIds);
    else candQuery = candQuery.limit(200);
    const { data: candidatos } = await candQuery;
    if (!candidatos?.length) {
      return new Response(JSON.stringify({ vaga_id, total: 0, resultados: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Perfis comportamentais (most recent per candidato)
    const ids = candidatos.map(c => c.id);
    const { data: perfis } = await supabase.from("perfis_comportamentais").select("*").in("candidato_id", ids).order("criado_em", { ascending: false });
    const perfilMap = new Map<string, any>();
    for (const p of (perfis || [])) if (!perfilMap.has(p.candidato_id)) perfilMap.set(p.candidato_id, p);

    const resultados = candidatos.map(c => {
      const tec = calcTecnico(vetores, c);
      const com = calcComportamental(perfilAlvo, perfilMap.get(c.id));
      const territ = calcTerritorial(distKm(vagaLat, vagaLon, c.latitude ? Number(c.latitude) : null, c.longitude ? Number(c.longitude) : null), raio);
      const total = Math.round(tec.score * pesos.tecnico + com.score * pesos.comportamental + territ.score * pesos.territorial);
      const alertas = [...tec.alertas];
      if (!perfilMap.has(c.id)) alertas.push("sem_avaliacao_comportamental");
      if (territ.dist == null) alertas.push("sem_geolocalizacao");
      const partes: string[] = [];
      if (com.score >= 75) partes.push("forte alinhamento comportamental");
      else if (com.score >= 50) partes.push("alinhamento comportamental moderado");
      if (territ.dist != null && territ.dist <= raio) partes.push(`mora perto (${territ.dist.toFixed(1)} km)`);
      else if (territ.dist != null) partes.push(`distância de ${territ.dist.toFixed(1)} km`);
      if (tec.ganhos.length) partes.push(`tem ${tec.ganhos.slice(0,2).join(", ")}`);
      if (tec.faltas.length) partes.push(`falta ${tec.faltas.slice(0,2).join(", ")}`);
      const explicacao = partes.length ? partes.join(". ") + "." : "Sem dados suficientes para explicação detalhada.";
      return {
        candidato_id: c.id,
        // Não exibir nome para empresas — apenas staff vê PII
        candidato_nome: isStaff ? c.nome_completo : null,
        score_total: total,
        score_tecnico: tec.score,
        score_comportamental: com.score,
        score_territorial: territ.score,
        distancia_km: territ.dist,
        alertas,
        explicacao_acessivel: explicacao,
        recomendacao_trilha: tec.faltas[0] ? `Sugerir trilha: ${tec.faltas[0]}` : null,
        pesos_aplicados: pesos,
      };
    }).sort((a, b) => b.score_total - a.score_total);

    // Persist top scores
    const rows = resultados.map(r => ({
      vaga_id, candidato_id: r.candidato_id,
      score_total: r.score_total, score_tecnico: r.score_tecnico,
      score_comportamental: r.score_comportamental, score_territorial: r.score_territorial,
      alertas: r.alertas, explicacao_acessivel: r.explicacao_acessivel,
      recomendacao_trilha: r.recomendacao_trilha, pesos_aplicados: r.pesos_aplicados,
      calculado_em: new Date().toISOString(),
    }));
    if (rows.length) {
      const { error: insErr } = await supabase.from("scores_match_explicavel").upsert(rows, { onConflict: "vaga_id,candidato_id" });
      if (insErr) console.error("upsert scores error", insErr);
    }

    return new Response(JSON.stringify({ vaga_id, total: resultados.length, resultados }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("match-vaga-candidato error", err);
    return new Response(JSON.stringify({ error: "Erro interno. Tente novamente." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});