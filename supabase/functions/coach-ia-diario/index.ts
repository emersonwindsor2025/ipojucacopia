import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

async function gerarMensagemIA(payload: any): Promise<{ titulo: string; mensagem: string }> {
  const system = `Você é o Coach IA do Hub Ipojuca, um mentor pessoal de carreira que acorda candidatos pela manhã com mensagens curtas, calorosas e práticas de coaching.
Use linguagem brasileira, em segunda pessoa, tom motivacional e de desenvolvimento humano (pessoal + profissional).
Adapte o tom ao perfil comportamental quando informado (DISC/Big Five). Sem clichês vazios.
Sempre cite UM dado concreto de progresso do candidato (curso, %, XP, badge ou meta) e termine com UMA ação específica para hoje (≤ 15 min).
Responda APENAS um JSON: {"titulo":"<até 50 chars>","mensagem":"<até 600 chars, com 2-3 parágrafos curtos>"}`;

  const user = `Dados do candidato:\n${JSON.stringify(payload, null, 2)}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Lovable AI ${res.status}: ${txt}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(content);
    return { titulo: parsed.titulo ?? "Bom dia!", mensagem: parsed.mensagem ?? content };
  } catch {
    return { titulo: "Bom dia!", mensagem: content };
  }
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

  try {
    const body = await req.json().catch(() => ({}));
    const candidatoIdEspecifico: string | undefined = body.candidato_id;

    // Selecionar candidatos ativos com coach habilitado (default = ativo)
    let q = supabase
      .from("candidatos")
      .select("id, nome_completo, como_chamar, area_atuacao_desejada, score_geral, status")
      .eq("status", "ativo")
      .eq("conta_ativa", true);
    if (candidatoIdEspecifico) q = q.eq("id", candidatoIdEspecifico);
    const { data: candidatos, error: errCand } = await q.limit(500);
    if (errCand) throw errCand;

    let enviadas = 0;
    const erros: any[] = [];

    for (const c of candidatos ?? []) {
      try {
        // Pular se já existir mensagem matinal hoje
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const { data: jaExiste } = await supabase
          .from("coach_mensagens")
          .select("id")
          .eq("candidato_id", c.id)
          .eq("tipo", "matinal")
          .gte("criada_em", hoje.toISOString())
          .maybeSingle();
        if (jaExiste) continue;

        // Verificar preferência ativa
        const { data: pref } = await supabase
          .from("coach_preferencias").select("*").eq("candidato_id", c.id).maybeSingle();
        if (pref && pref.ativo === false) continue;

        // Coletar progresso EAD
        const { data: matriculas } = await supabase
          .from("ead_matriculas")
          .select("id, status, progresso_pct, nota_final, iniciado_em, concluido_em, ead_cursos(titulo, nivel, carga_horaria_min)")
          .eq("candidato_id", c.id);

        const { data: xpEventos } = await supabase
          .from("ead_xp_eventos").select("xp").eq("candidato_id", c.id);
        const xpTotal = (xpEventos ?? []).reduce((s, e) => s + (e.xp ?? 0), 0);

        const { data: badges } = await supabase
          .from("ead_conquistas_candidato").select("conquista_id, conquistada_em, ead_conquistas(nome, descricao)").eq("candidato_id", c.id);

        // Perfil comportamental para tom adaptativo
        const { data: perfilCom } = await supabase
          .from("avaliacoes_comportamentais").select("status").eq("candidato_id", c.id).maybeSingle();

        const emAndamento = (matriculas ?? []).filter(m => m.status === "em_andamento");
        const concluidos = (matriculas ?? []).filter(m => m.status === "concluido").length;
        const proxCurso = emAndamento.sort((a, b) => Number(b.progresso_pct) - Number(a.progresso_pct))[0];

        const payload = {
          nome: c.como_chamar || c.nome_completo?.split(" ")[0],
          area_interesse: c.area_atuacao_desejada,
          tom_preferido: pref?.tom_preferido ?? "adaptativo",
          tem_perfil_comportamental: perfilCom?.status === "concluido",
          ead: {
            xp_total: xpTotal,
            cursos_concluidos: concluidos,
            cursos_em_andamento: emAndamento.length,
            badges_total: badges?.length ?? 0,
            ultima_badge: badges?.[0]?.ead_conquistas?.nome,
            proximo_curso: proxCurso ? {
              titulo: (proxCurso as any).ead_cursos?.titulo,
              progresso_pct: Number(proxCurso.progresso_pct),
              nivel: (proxCurso as any).ead_cursos?.nivel,
            } : null,
          },
          data_iso: new Date().toISOString(),
        };

        const { titulo, mensagem } = await gerarMensagemIA(payload);

        const { error: errIns } = await supabase.from("coach_mensagens").insert({
          candidato_id: c.id,
          tipo: "matinal",
          titulo, mensagem,
          contexto: payload,
        });
        if (errIns) throw errIns;
        enviadas++;
      } catch (e: any) {
        erros.push({ candidato_id: c.id, erro: e.message });
      }
    }

    return new Response(JSON.stringify({ ok: true, enviadas, total: candidatos?.length ?? 0, erros }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});