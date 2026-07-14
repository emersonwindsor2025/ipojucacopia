import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify user authentication
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Usuário não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roles } = await anonClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    const allowed = (roles || []).some((r: any) => r.role === "secretaria" || r.role === "admin");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = z.object({
      candidatura_id: z.string().uuid(),
      candidato_id: z.string().uuid(),
      vaga_id: z.string().uuid(),
    }).safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Payload inválido", details: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { candidatura_id, candidato_id, vaga_id } = parsed.data;

    const supabase = createClient(supabaseUrl, serviceKey);

    // Fetch candidate behavioral profile
    const { data: perfil } = await supabase
      .from("perfis_comportamentais")
      .select("*")
      .eq("candidato_id", candidato_id)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!perfil) {
      return new Response(JSON.stringify({ error: "Candidato não possui perfil comportamental" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch vacancy behavioral profile
    const { data: perfilVaga } = await supabase
      .from("perfil_comportamental_vaga")
      .select("*")
      .eq("vaga_id", vaga_id)
      .maybeSingle();

    // Default weights if no vacancy profile
    const pv = perfilVaga || {
      peso_d: 3, peso_i: 3, peso_s: 3, peso_c: 3,
      peso_abertura: 3, peso_consciencia: 3, peso_extroversao: 3,
      peso_agradabilidade: 3, peso_neuroticismo: 3,
    };

    // Calculate DISC fit
    const discDims = [
      { score: Number(perfil.score_d), peso: pv.peso_d },
      { score: Number(perfil.score_i), peso: pv.peso_i },
      { score: Number(perfil.score_s), peso: pv.peso_s },
      { score: Number(perfil.score_c), peso: pv.peso_c },
    ];

    // Weighted distance: higher peso = more important that candidate scores high
    const totalPeso = discDims.reduce((s, d) => s + d.peso, 0);
    const discFit = discDims.reduce((acc, d) => {
      const expected = (d.peso / 5) * 100; // peso 5 = expect 100, peso 1 = expect 20
      const distance = Math.abs(d.score - expected);
      return acc + (distance * d.peso);
    }, 0);
    const scoreFitDisc = Math.max(0, Math.round(100 - (discFit / totalPeso)));

    // Calculate Big Five fit
    const b5Dims = [
      { score: Number(perfil.bf_abertura), peso: pv.peso_abertura },
      { score: Number(perfil.bf_consciencia), peso: pv.peso_consciencia },
      { score: Number(perfil.bf_extroversao), peso: pv.peso_extroversao },
      { score: Number(perfil.bf_agradabilidade), peso: pv.peso_agradabilidade },
      { score: 100 - Number(perfil.bf_neuroticismo), peso: pv.peso_neuroticismo }, // inverted
    ];

    const totalPesoB5 = b5Dims.reduce((s, d) => s + d.peso, 0);
    const b5Fit = b5Dims.reduce((acc, d) => {
      const expected = (d.peso / 5) * 100;
      const distance = Math.abs(d.score - expected);
      return acc + (distance * d.peso);
    }, 0);
    const scoreFitBig5 = Math.max(0, Math.round(100 - (b5Fit / totalPesoB5)));

    const scoreComportamental = Math.round(scoreFitDisc * 0.55 + scoreFitBig5 * 0.45);

    // Call AI for analysis
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    let justificativa = "";
    let perguntasEntrevista: string[] = [];
    let recomendacao = scoreComportamental >= 50;

    if (LOVABLE_API_KEY) {
      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              {
                role: "system",
                content: `Você é um especialista em análise comportamental com formação em metodologia DISC e Big Five, com experiência em recrutamento para o mercado industrial do Nordeste brasileiro.
Analise o perfil comportamental do candidato e o perfil ideal da vaga e retorne APENAS um JSON com:
{
  "justificativa": "string (3 linhas em português simples, sem jargão)",
  "perguntas_entrevista": ["string", "string", "string"],
  "pontos_fortes": ["string", "string", "string"],
  "pontos_atencao": ["string", "string"],
  "recomendacao": boolean
}
Nas perguntas, use a técnica STAR (Situação, Tarefa, Ação, Resultado) adaptada para o contexto operacional de Ipojuca e Suape.
Linguagem acessível — a secretaria não tem formação em psicologia.`,
              },
              {
                role: "user",
                content: JSON.stringify({
                  perfil_candidato: {
                    disc: { D: perfil.score_d, I: perfil.score_i, S: perfil.score_s, C: perfil.score_c },
                    perfil_primario: perfil.perfil_primario,
                    perfil_secundario: perfil.perfil_secundario,
                    big_five: {
                      abertura: perfil.bf_abertura,
                      consciencia: perfil.bf_consciencia,
                      extroversao: perfil.bf_extroversao,
                      agradabilidade: perfil.bf_agradabilidade,
                      neuroticismo: perfil.bf_neuroticismo,
                    },
                    risco_turnover: perfil.risco_turnover,
                  },
                  perfil_vaga: {
                    pesos_disc: { D: pv.peso_d, I: pv.peso_i, S: pv.peso_s, C: pv.peso_c },
                    pesos_big5: {
                      abertura: pv.peso_abertura,
                      consciencia: pv.peso_consciencia,
                      extroversao: pv.peso_extroversao,
                      agradabilidade: pv.peso_agradabilidade,
                      neuroticismo: pv.peso_neuroticismo,
                    },
                  },
                  score_fit: scoreComportamental,
                }),
              },
            ],
            tools: [{
              type: "function",
              function: {
                name: "analise_comportamental",
                description: "Retorna a análise comportamental do candidato para a vaga",
                parameters: {
                  type: "object",
                  properties: {
                    justificativa: { type: "string" },
                    perguntas_entrevista: { type: "array", items: { type: "string" } },
                    pontos_fortes: { type: "array", items: { type: "string" } },
                    pontos_atencao: { type: "array", items: { type: "string" } },
                    recomendacao: { type: "boolean" },
                  },
                  required: ["justificativa", "perguntas_entrevista", "pontos_fortes", "pontos_atencao", "recomendacao"],
                },
              },
            }],
            tool_choice: { type: "function", function: { name: "analise_comportamental" } },
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
          if (toolCall) {
            const analysis = JSON.parse(toolCall.function.arguments);
            justificativa = analysis.justificativa;
            perguntasEntrevista = analysis.perguntas_entrevista;
            recomendacao = analysis.recomendacao;
          }
        }
      } catch (e) {
        console.error("AI analysis error:", e);
      }
    }

    // Save to database
    const { error: insertError } = await supabase
      .from("scores_candidatura_comportamental")
      .upsert({
        candidatura_id,
        candidato_id,
        vaga_id,
        score_comportamental: scoreComportamental,
        score_fit_disc: scoreFitDisc,
        score_fit_big5: scoreFitBig5,
        risco_turnover: perfil.risco_turnover,
        perguntas_entrevista: perguntasEntrevista,
        justificativa,
        recomendacao,
        calculado_em: new Date().toISOString(),
      }, { onConflict: "candidatura_id" });

    if (insertError) {
      console.error("Insert error:", insertError);
    }

    return new Response(JSON.stringify({
      score_comportamental: scoreComportamental,
      score_fit_disc: scoreFitDisc,
      score_fit_big5: scoreFitBig5,
      risco_turnover: perfil.risco_turnover,
      justificativa,
      perguntas_entrevista: perguntasEntrevista,
      recomendacao,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
