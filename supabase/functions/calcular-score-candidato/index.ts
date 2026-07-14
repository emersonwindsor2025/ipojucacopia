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

    // Role check: only secretaria/admin can compute scores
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
      candidato_id: z.string().uuid(),
      vaga_id: z.string().uuid(),
      candidatura_id: z.string().uuid(),
    }).safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: "Payload inválido", details: parsed.error.flatten() }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const { candidato_id, vaga_id, candidatura_id } = parsed.data;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch candidato
    const { data: candidato, error: candErr } = await supabase
      .from("candidatos")
      .select("*")
      .eq("id", candidato_id)
      .single();
    if (candErr) throw new Error(`Candidato não encontrado: ${candErr.message}`);

    // Fetch vaga
    const { data: vaga, error: vagaErr } = await supabase
      .from("vagas")
      .select("*, empresas(nome)")
      .eq("id", vaga_id)
      .single();
    if (vagaErr) throw new Error(`Vaga não encontrada: ${vagaErr.message}`);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY não configurada");

    const systemPrompt = `Você é um especialista em recrutamento. Analise o perfil do candidato e os requisitos da vaga e retorne um JSON com:
- score_tecnico (0 a 100): compatibilidade de skills, escolaridade e experiência
- score_comportamental (0 a 100): compatibilidade de perfil comportamental
- score_geral (0 a 100): média ponderada (60% técnico, 40% comportamental)
- pontos_fortes: array de strings com até 3 pontos fortes do candidato para esta vaga
- gaps: array de strings com até 3 gaps identificados
- justificativa: string de 2 linhas explicando a recomendação em linguagem simples para a secretaria
- recomendar: boolean

Responda apenas com o JSON, sem texto adicional.`;

    const userPrompt = `PERFIL DO CANDIDATO:
Nome: ${candidato.nome_completo}
Escolaridade: ${candidato.escolaridade || "Não informado"}
Cursos técnicos: ${candidato.cursos_tecnicos || "Nenhum"}
Skills: ${(candidato.skills || []).join(", ") || "Nenhuma"}
Área desejada: ${candidato.area_atuacao_desejada || "Não informada"}
Situação atual: ${candidato.situacao_atual || "Não informada"}
Idioma: ${candidato.idioma || "Não informado"}
CNH: ${candidato.cnh || "Não possui"}
PCD: ${candidato.is_pcd ? "Sim" : "Não"}
MEI: ${candidato.tem_mei ? "Sim" : "Não"}
Quer empreender: ${candidato.quer_empreender ? "Sim" : "Não"}

REQUISITOS DA VAGA:
Título: ${vaga.titulo}
Área: ${vaga.area || "Não especificada"}
Nível: ${vaga.nivel || "Não especificado"}
Modalidade: ${vaga.modalidade || "Não especificada"}
Descrição: ${vaga.descricao || "Sem descrição"}
Perfil técnico: ${JSON.stringify(vaga.perfil_tecnico || {})}
Perfil comportamental: ${JSON.stringify(vaga.perfil_comportamental || {})}`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "score_candidato",
              description: "Return the matching score analysis",
              parameters: {
                type: "object",
                properties: {
                  score_tecnico: { type: "number" },
                  score_comportamental: { type: "number" },
                  score_geral: { type: "number" },
                  pontos_fortes: { type: "array", items: { type: "string" } },
                  gaps: { type: "array", items: { type: "string" } },
                  justificativa: { type: "string" },
                  recomendar: { type: "boolean" },
                },
                required: [
                  "score_tecnico", "score_comportamental", "score_geral",
                  "pontos_fortes", "gaps", "justificativa", "recomendar",
                ],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "score_candidato" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Adicione créditos em Settings > Workspace > Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResponse.text();
      console.error("AI error:", status, errText);
      throw new Error(`Erro na API de IA: ${status}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("Resposta da IA sem tool call");

    const scoreResult = JSON.parse(toolCall.function.arguments);

    // Save to candidaturas
    const { error: updateErr } = await supabase
      .from("candidaturas")
      .update({
        score_ia: scoreResult.score_geral,
        score_detalhes: scoreResult,
      })
      .eq("id", candidatura_id);
    if (updateErr) throw new Error(`Erro ao salvar score: ${updateErr.message}`);

    return new Response(JSON.stringify(scoreResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("calcular-score error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
