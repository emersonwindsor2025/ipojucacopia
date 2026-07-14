import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "npm:zod@3.23.8";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { rateLimit, clientKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ARQUETIPOS_VALIDOS = [
  "executor", "comunicador", "planejador", "analista",
  "negociador", "mentor", "inovador", "operacional",
  "cuidador", "estrategista", "especialista", "empreendedor",
] as const;

const SYSTEM = `Você é um especialista em DISC Febracis e Big Five aplicado a vagas de emprego.
Receba TÍTULO + DESCRIÇÃO + ÁREA + NÍVEL de uma vaga e devolva, via tool call, o perfil comportamental ideal.

Arquétipos disponíveis (escolha UM):
- executor: foco em resultados, decisão rápida
- comunicador: sociável, persuasivo
- planejador: estável, rotineiro
- analista: detalhista, dados
- negociador: firmeza + relacionamento
- mentor: desenvolve pessoas
- inovador: cria soluções novas
- operacional: mão na massa, procedimento
- cuidador: empatia, atendimento humano
- estrategista: visão de longo prazo
- especialista: domínio técnico profundo
- empreendedor: autônomo, tolera risco

Pesos DISC (1=irrelevante, 5=crítico): d, i, s, c
Pesos Big Five (1-5): extroversao, agradabilidade, consciencia, neuroticismo, abertura
(neuroticismo BAIXO = profissional estável sob pressão)

Justifique em 1 frase curta o porquê do arquétipo.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Auth: exige usuário autenticado (empresa/secretaria/admin usam esta função)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const anon = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: claims, error: authErr } = await anon.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (authErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Token inválido" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claims.claims.sub as string;

    // Rate limit por usuário (consumo de IA)
    const rl = rateLimit(`sugerir-perfil:${userId}`, 15, 60_000);
    if (!rl.ok) {
      return new Response(JSON.stringify({ error: "Muitas requisições. Aguarde alguns segundos." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const Body = z.object({
      titulo: z.string().min(1).max(200),
      descricao: z.string().max(4000).optional().default(""),
      area: z.string().max(100).optional().default(""),
      nivel: z.string().max(50).optional().default(""),
      cbo_codigo: z.string().max(20).optional().default(""),
      cbo_titulo: z.string().max(200).optional().default(""),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Entrada inválida", detalhes: parsed.error.flatten().fieldErrors }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { titulo, descricao, area, nivel, cbo_codigo, cbo_titulo } = parsed.data;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cboLine = cbo_codigo
      ? `CBO: ${cbo_codigo} — ${cbo_titulo || "(sem título)"}\n`
      : "";
    const userMsg = `Vaga: ${titulo}\n${cboLine}Área: ${area || "—"}\nNível: ${nivel || "—"}\nDescrição: ${descricao || "(sem descrição)"}`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userMsg },
        ],
        tools: [{
          type: "function",
          function: {
            name: "sugerir_perfil",
            description: "Devolve o perfil comportamental ideal da vaga",
            parameters: {
              type: "object",
              additionalProperties: false,
              properties: {
                arquetipo: { type: "string", enum: [...ARQUETIPOS_VALIDOS] },
                justificativa: { type: "string" },
                peso_d: { type: "integer", minimum: 1, maximum: 5 },
                peso_i: { type: "integer", minimum: 1, maximum: 5 },
                peso_s: { type: "integer", minimum: 1, maximum: 5 },
                peso_c: { type: "integer", minimum: 1, maximum: 5 },
                peso_extroversao: { type: "integer", minimum: 1, maximum: 5 },
                peso_agradabilidade: { type: "integer", minimum: 1, maximum: 5 },
                peso_consciencia: { type: "integer", minimum: 1, maximum: 5 },
                peso_neuroticismo: { type: "integer", minimum: 1, maximum: 5 },
                peso_abertura: { type: "integer", minimum: 1, maximum: 5 },
                resp_trabalho_equipe: { type: "string", enum: ["individual", "equipe", "ambos"] },
                resp_ritmo: { type: "string", enum: ["acelerado", "metodico", "variado"] },
                resp_lideranca: { type: "boolean" },
                resp_imprevistos: { type: "string", enum: ["frequente", "raro", "nunca"] },
                resp_publico_externo: { type: "boolean" },
                resp_atencao_detalhe: { type: "string", enum: ["alta", "media", "baixa"] },
              },
              required: [
                "arquetipo", "justificativa",
                "peso_d", "peso_i", "peso_s", "peso_c",
                "peso_extroversao", "peso_agradabilidade", "peso_consciencia", "peso_neuroticismo", "peso_abertura",
                "resp_trabalho_equipe", "resp_ritmo", "resp_lideranca",
                "resp_imprevistos", "resp_publico_externo", "resp_atencao_detalhe",
              ],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "sugerir_perfil" } },
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "Limite de requisições atingido. Tente novamente em alguns segundos." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Adicione créditos em Configurações." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!resp.ok) {
      const text = await resp.text();
      return new Response(JSON.stringify({ error: "Falha na IA", detalhe: text }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      return new Response(JSON.stringify({ error: "IA não retornou perfil estruturado" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const perfil = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ perfil }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("sugerir-perfil-comportamental erro:", err);
    return new Response(JSON.stringify({ error: err?.message || "Erro interno" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});