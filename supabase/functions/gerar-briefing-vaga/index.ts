import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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

    const serviceClient = createClient(supabaseUrl, supabaseKey);
    const { data: roles } = await serviceClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    const allowed = (roles || []).some((r: any) => r.role === "secretaria" || r.role === "admin");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = z.object({ vaga_id: z.string().uuid() })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: "Payload inválido", details: parsed.error.flatten() }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const { vaga_id } = parsed.data;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch vaga
    const { data: vaga, error: vagaErr } = await supabase
      .from("vagas")
      .select("*, empresas(nome)")
      .eq("id", vaga_id)
      .single();
    if (vagaErr) throw new Error(`Vaga não encontrada: ${vagaErr.message}`);

    // Top 5 candidaturas by score
    const { data: candidaturas, error: candErr } = await supabase
      .from("candidaturas")
      .select("*, candidatos(nome_completo, area_atuacao_desejada, escolaridade, skills)")
      .eq("vaga_id", vaga_id)
      .not("score_ia", "is", null)
      .order("score_ia", { ascending: false })
      .limit(5);
    if (candErr) throw new Error(candErr.message);

    if (!candidaturas?.length) {
      return new Response(
        JSON.stringify({ briefing: `Para a vaga de ${vaga.titulo}, ainda não há candidatos com score calculado. Execute o cálculo de score nos candidatos inscritos primeiro.` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY não configurada");

    const candidatosInfo = candidaturas.map((c: any, i: number) => {
      const cand = c.candidatos;
      const det = c.score_detalhes || {};
      return `${i + 1}. ${cand.nome_completo} — Score: ${c.score_ia}/100
   Área: ${cand.area_atuacao_desejada || "N/A"} | Escolaridade: ${cand.escolaridade || "N/A"}
   Skills: ${(cand.skills || []).join(", ") || "N/A"}
   Pontos fortes: ${(det.pontos_fortes || []).join(", ") || "N/A"}
   Gaps: ${(det.gaps || []).join(", ") || "N/A"}
   Recomendado: ${det.recomendar ? "Sim" : "Não"}`;
    }).join("\n\n");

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
            content: "Você é um consultor de RH da Prefeitura de Ipojuca. Escreva briefings claros e objetivos em português, sem jargões técnicos de RH. Use linguagem acolhedora e direta.",
          },
          {
            role: "user",
            content: `Gere um briefing para a secretaria sobre os candidatos mais compatíveis com a vaga.

VAGA: ${vaga.titulo}
Empresa: ${(vaga.empresas as any)?.nome || "N/A"}
Área: ${vaga.area || "N/A"}
Nível: ${vaga.nivel || "N/A"}

TOP CANDIDATOS:
${candidatosInfo}

Formato do briefing:
1. Um parágrafo introdutório sobre a vaga
2. Para cada candidato: nome, score, por que é compatível (1 frase), e o que pode ser desenvolvido (1 frase)
3. Recomendação final: quem chamar primeiro para entrevista`,
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`Erro na IA: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const briefing = aiData.choices?.[0]?.message?.content || "Não foi possível gerar o briefing.";

    return new Response(JSON.stringify({ briefing }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("gerar-briefing error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
