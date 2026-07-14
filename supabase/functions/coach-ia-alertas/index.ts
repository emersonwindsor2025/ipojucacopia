import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

async function gerarMensagemIA(tipo: string, payload: any): Promise<{ titulo: string; mensagem: string }> {
  const system = `Você é o Coach IA do Hub Ipojuca. Gere um alerta curto, empático e prático (PT-BR, 2ª pessoa).
Tipo: ${tipo}. Use coaching de carreira + desenvolvimento pessoal. Cite UM dado concreto e UMA ação para hoje.
Responda JSON: {"titulo":"<até 50 chars>","mensagem":"<até 500 chars>"}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(payload) },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error(`Lovable AI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content ?? "{}";
  try {
    const p = JSON.parse(content);
    return { titulo: p.titulo ?? "Atenção!", mensagem: p.mensagem ?? content };
  } catch { return { titulo: "Atenção!", mensagem: content }; }
}

async function jaTemAlertaHoje(supabase: any, candidatoId: string, tipo: string) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const { data } = await supabase
    .from("coach_mensagens").select("id")
    .eq("candidato_id", candidatoId).eq("tipo", tipo)
    .gte("criada_em", hoje.toISOString()).maybeSingle();
  return !!data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const cronSecret = Deno.env.get("CRON_SECRET");
  const provided = req.headers.get("x-cron-secret");
  const isCron = !!cronSecret && provided === cronSecret;
  if (!isCron) {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const anon = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!);
    const svc0 = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: { user } } = await anon.auth.getUser(authHeader.replace("Bearer ", ""));
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { data: roles } = await svc0.from("user_roles").select("role").eq("user_id", user.id);
    const ok = (roles || []).some((r: any) => r.role === "admin" || r.role === "secretaria");
    if (!ok) return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
  const enviadas: any[] = [];

  try {
    // 1) Inatividade: matrículas em andamento sem progresso há 3+ dias
    const tresDiasAtras = new Date(Date.now() - 3 * 86400000).toISOString();
    const { data: matriculasInativas } = await supabase
      .from("ead_matriculas")
      .select("id, candidato_id, progresso_pct, iniciado_em, ead_cursos(titulo), candidatos(id, como_chamar, nome_completo, status, conta_ativa)")
      .eq("status", "em_andamento")
      .lt("iniciado_em", tresDiasAtras)
      .limit(200);

    for (const m of matriculasInativas ?? []) {
      const cand: any = (m as any).candidatos;
      if (!cand || cand.status !== "ativo" || !cand.conta_ativa) continue;
      // último progresso
      const { data: ultProg } = await supabase
        .from("ead_progresso_aulas").select("concluida_em").eq("matricula_id", m.id)
        .order("concluida_em", { ascending: false }).limit(1).maybeSingle();
      const ultData = ultProg?.concluida_em ? new Date(ultProg.concluida_em) : new Date((m as any).iniciado_em);
      const diasParado = Math.floor((Date.now() - ultData.getTime()) / 86400000);
      if (diasParado < 3) continue;
      if (await jaTemAlertaHoje(supabase, m.candidato_id, "alerta_inatividade")) continue;

      try {
        const { titulo, mensagem } = await gerarMensagemIA("alerta_inatividade", {
          nome: cand.como_chamar || cand.nome_completo?.split(" ")[0],
          curso: (m as any).ead_cursos?.titulo,
          progresso_pct: Number(m.progresso_pct),
          dias_sem_estudar: diasParado,
        });
        await supabase.from("coach_mensagens").insert({
          candidato_id: m.candidato_id, tipo: "alerta_inatividade",
          titulo, mensagem, contexto: { matricula_id: m.id, dias: diasParado },
        });
        enviadas.push({ tipo: "alerta_inatividade", candidato_id: m.candidato_id });
      } catch (e: any) { /* skip */ }
    }

    // 2) Marco: curso recém-concluído nas últimas 24h sem alerta
    const umDiaAtras = new Date(Date.now() - 86400000).toISOString();
    const { data: concluidos } = await supabase
      .from("ead_matriculas")
      .select("id, candidato_id, nota_final, concluido_em, ead_cursos(titulo), candidatos(como_chamar, nome_completo, status, conta_ativa)")
      .eq("status", "concluido")
      .gte("concluido_em", umDiaAtras)
      .limit(200);

    for (const m of concluidos ?? []) {
      const cand: any = (m as any).candidatos;
      if (!cand || cand.status !== "ativo") continue;
      if (await jaTemAlertaHoje(supabase, m.candidato_id, "alerta_marco")) continue;
      try {
        const { titulo, mensagem } = await gerarMensagemIA("alerta_marco_conclusao", {
          nome: cand.como_chamar || cand.nome_completo?.split(" ")[0],
          curso: (m as any).ead_cursos?.titulo, nota: Number(m.nota_final ?? 0),
        });
        await supabase.from("coach_mensagens").insert({
          candidato_id: m.candidato_id, tipo: "alerta_marco",
          titulo, mensagem, contexto: { matricula_id: m.id },
        });
        enviadas.push({ tipo: "alerta_marco", candidato_id: m.candidato_id });
      } catch {
        // Melhor-esforço: falha no alerta individual não interrompe o lote
      }
    }

    return new Response(JSON.stringify({ ok: true, enviadas, total: enviadas.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});