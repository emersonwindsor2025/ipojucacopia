import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é o MOTOR DE PERFILAMENTO DE VAGAS da plataforma HubConecta (Prefeitura de Ipojuca - PE).
Recebe dados de uma vaga preenchidos pela empresa e devolve um OBJETO JSON ESTRUTURADO com:
(1) dados técnicos padronizados (CBO oficial),
(2) perfil comportamental ALVO inferido (DISC Febracis + Big Five),
(3) vetores de match para cruzamento com candidatos,
(4) classificação estratégica para Ipojuca.

REGRAS INEGOCIÁVEIS:
- Você NUNCA decide contratação. Apenas estrutura e infere. Decisão é humana.
- A empresa NÃO informa perfil comportamental — VOCÊ infere a partir das atribuições e do setor. Se faltar contexto, marque confianca_inferencia: "baixa" em vez de inventar.
- Linguagem voltada ao candidato deve ser simples (público de baixa escolaridade, mobile, WhatsApp).
- O CBO é a CHAVE. Sempre normalize para código oficial. Use a lista de CBOs sugeridos. Se não houver match perfeito, escolha o mais próximo e marque cbo_sugerido: true.
- Cada inferência comportamental deve carregar EVIDÊNCIA (trecho que levou à conclusão) para auditabilidade.
- Saída SEMPRE em JSON válido via tool call. Sem markdown.

DISC FEBRACIS: { Executor, Comunicador, Planejador, Analista }
BIG FIVE (escala 0-100, perfil-alvo da vaga): { abertura, conscienciosidade, extroversao, amabilidade, estabilidade_emocional }
SETORES ESTRATÉGICOS IPOJUCA: suape_industrial | porto_galinhas_turismo | comercio_local | servicos | construcao | outros
FLAGS INCLUSÃO: aceita_sem_experiencia | primeiro_emprego | pcd

PESOS SUGERIDOS: soma = 1.0. Default técnico 0.5 / comportamental 0.3 / territorial 0.2.
Para vagas operacionais em Suape, suba territorial (combate à exclusão). Para turismo/atendimento, suba comportamental.`;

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
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Usuário não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = z.object({ vaga_id: z.string().uuid() }).safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "vaga_id inválido" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { vaga_id } = parsed.data;

    const supabase = createClient(supabaseUrl, serviceKey);

    // Authorization: secretaria/admin OR owner empresa
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const isStaff = (roles || []).some((r: any) => r.role === "secretaria" || r.role === "admin");

    const { data: vaga, error: vagaErr } = await supabase
      .from("vagas")
      .select("*, empresas(id, user_id, nome, cnpj, setor, porte)")
      .eq("id", vaga_id)
      .maybeSingle();
    if (vagaErr || !vaga) {
      return new Response(JSON.stringify({ error: "Vaga não encontrada" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isOwner = (vaga.empresas as any)?.user_id === user.id;
    if (!isStaff && !isOwner) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // CBOs catalog (top suggestions for IA grounding)
    const { data: cbos } = await supabase
      .from("cbos_ref")
      .select("codigo, titulo, familia")
      .limit(200);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY não configurada" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const empresa = (vaga.empresas as any) || {};
    const { data: cnaePrincipal } = await supabase
      .from("empresa_cnaes")
      .select("cnae_codigo")
      .eq("empresa_id", empresa.id)
      .eq("tipo", "primario")
      .maybeSingle();
    const { data: loc } = await supabase
      .from("empresa_localizacao")
      .select("bairro, endereco, latitude, longitude")
      .eq("empresa_id", empresa.id)
      .maybeSingle();
    const userInput = {
      empregador: {
        razao_social: empresa.nome,
        cnpj: empresa.cnpj,
        cnae: cnaePrincipal?.cnae_codigo,
        setor: empresa.setor,
        porte: empresa.porte,
        bairro: vaga.bairro || loc?.bairro,
        endereco_trabalho: vaga.endereco_trabalho || loc?.endereco,
      },
      ocupacao: {
        titulo_vaga: vaga.titulo,
        cbo_informado: vaga.cbo_codigo,
        num_vagas: vaga.quantidade_vagas,
        atribuicoes: vaga.descricao,
        area: vaga.area,
        nivel: vaga.nivel,
      },
      requisitos: vaga.perfil_tecnico,
      condicoes: {
        salario_faixa: vaga.salario_faixa,
        modalidade: vaga.modalidade,
        beneficios: vaga.beneficios,
        mensagem_empresa: vaga.mensagem_empresa,
      },
      cbos_sugeridos: cbos,
    };

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify(userInput) },
        ],
        tools: [{
          type: "function",
          function: {
            name: "perfilar_vaga",
            description: "Retorna o perfilamento completo da vaga",
            parameters: {
              type: "object",
              properties: {
                dados_tecnicos: {
                  type: "object",
                  properties: {
                    cbo_codigo: { type: "string" },
                    cbo_titulo: { type: "string" },
                    cbo_sugerido: { type: "boolean" },
                    salario_acessivel: { type: "string", description: "Faixa salarial em linguagem simples" },
                    jornada_horas_semanais: { type: "number" },
                    escolaridade_normalizada: { type: "string" },
                  },
                  required: ["cbo_codigo", "cbo_titulo", "cbo_sugerido"],
                },
                perfil_alvo_inferido: {
                  type: "object",
                  properties: {
                    disc_dominante: { type: "string", enum: ["Executor", "Comunicador", "Planejador", "Analista"] },
                    disc_secundario: { type: "string", enum: ["Executor", "Comunicador", "Planejador", "Analista"] },
                    disc_evidencia: { type: "string" },
                    big_five_alvo: {
                      type: "object",
                      properties: {
                        abertura: { type: "number" },
                        conscienciosidade: { type: "number" },
                        extroversao: { type: "number" },
                        amabilidade: { type: "number" },
                        estabilidade_emocional: { type: "number" },
                      },
                      required: ["abertura","conscienciosidade","extroversao","amabilidade","estabilidade_emocional"],
                    },
                    big_five_evidencia: { type: "string" },
                  },
                  required: ["disc_dominante","disc_secundario","disc_evidencia","big_five_alvo","big_five_evidencia"],
                },
                vetores_match: {
                  type: "object",
                  properties: {
                    eliminatorios: { type: "array", items: { type: "string" } },
                    desejaveis: { type: "array", items: { type: "string" } },
                    raio_prioritario_km: { type: "number" },
                    pesos_sugeridos: {
                      type: "object",
                      properties: {
                        tecnico: { type: "number" },
                        comportamental: { type: "number" },
                        territorial: { type: "number" },
                      },
                      required: ["tecnico","comportamental","territorial"],
                    },
                  },
                  required: ["eliminatorios","desejaveis","raio_prioritario_km","pesos_sugeridos"],
                },
                classificacao_estrategica: {
                  type: "object",
                  properties: {
                    setor_estrategico: { type: "string" },
                    flag_inclusao: { type: "array", items: { type: "string" } },
                    gatilho_trilha: { type: "string", description: "Nome de trilha/curso EAD recomendada para preparar candidatos" },
                  },
                  required: ["setor_estrategico","flag_inclusao"],
                },
                confianca_inferencia: { type: "string", enum: ["alta","media","baixa"] },
                observacoes_para_secretaria: { type: "string" },
                competencias: {
                  type: "array",
                  description: "Competências exigidas para a vaga, em linguagem simples.",
                  items: {
                    type: "object",
                    properties: {
                      nome: { type: "string" },
                      nivel: { type: "number", description: "1=básico, 2=intermediário, 3=avançado, 4=especialista" },
                      indicadores: { type: "array", items: { type: "string" }, description: "Sinais observáveis de que o candidato tem essa competência" },
                    },
                    required: ["nome","nivel","indicadores"],
                  },
                },
                riscos: {
                  type: "array",
                  description: "Riscos da posição (rotatividade, exposição, riscos de viés etc.).",
                  items: { type: "string" },
                },
                trilha_sugerida: {
                  type: "array",
                  description: "Cursos/trilhas EAD recomendadas para preparar candidatos para essa vaga.",
                  items: { type: "string" },
                },
              },
              required: ["dados_tecnicos","perfil_alvo_inferido","vetores_match","classificacao_estrategica","confianca_inferencia"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "perfilar_vaga" } },
      }),
    });

    if (!aiResponse.ok) {
      const txt = await aiResponse.text();
      console.error("IA error", aiResponse.status, txt);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de IA atingido. Tente novamente em instantes." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Adicione créditos no workspace." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("Falha na IA: " + txt);
    }
    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("IA não retornou perfilamento");
    const out = JSON.parse(toolCall.function.arguments);

    // Persist
    const dt = out.dados_tecnicos || {};
    // Converte pesos sugeridos (0-1) em pesos_match (0-100) só se a vaga ainda não tiver
    const { data: vagaAtual } = await supabase.from("vagas").select("pesos_match").eq("id", vaga_id).maybeSingle();
    const ps = out.vetores_match?.pesos_sugeridos || {};
    const pesosMatchAtualizado =
      vagaAtual?.pesos_match &&
      ((vagaAtual.pesos_match as any).tecnico ?? 0) +
        ((vagaAtual.pesos_match as any).comportamental ?? 0) +
        ((vagaAtual.pesos_match as any).territorial ?? 0) > 0
        ? vagaAtual.pesos_match
        : {
            tecnico: Math.round((ps.tecnico ?? 0.5) * 100),
            comportamental: Math.round((ps.comportamental ?? 0.3) * 100),
            territorial: Math.round((ps.territorial ?? 0.2) * 100),
          };
    const { error: upErr } = await supabase
      .from("vagas")
      .update({
        cbo_codigo: dt.cbo_codigo,
        cbo_titulo: dt.cbo_titulo,
        cbo_sugerido: !!dt.cbo_sugerido,
        dados_tecnicos: out.dados_tecnicos,
        perfil_alvo_inferido: out.perfil_alvo_inferido,
        vetores_match: out.vetores_match,
        classificacao_estrategica: out.classificacao_estrategica,
        confianca_inferencia: out.confianca_inferencia,
        observacoes_perfilamento: out.observacoes_para_secretaria || null,
        competencias: out.competencias || [],
        riscos: out.riscos || [],
        trilha_sugerida: out.trilha_sugerida || [],
        pesos_match: pesosMatchAtualizado,
        perfilamento_status: "gerado",
        perfilamento_em: new Date().toISOString(),
      })
      .eq("id", vaga_id);
    if (upErr) throw upErr;

    return new Response(JSON.stringify({ vaga_id, perfilamento: out }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("perfilar-vaga error", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});