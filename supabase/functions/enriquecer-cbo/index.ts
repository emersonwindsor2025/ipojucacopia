import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

// Edge Function: enriquecer-cbo
// Lê candidatos SEM cbo_codigo e sem sugestão pendente, pede para a IA
// classificar a ocupação CBO e grava em candidato_cbo_sugestoes (até 3 por candidato).
// "IA informa, Secretaria decide": NUNCA escreve em candidatos.cbo_codigo aqui.

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

type Confianca = "alta" | "media" | "baixa";

type SugestaoIA = {
  cbo_codigo: string;
  cbo_titulo: string;
  confianca: Confianca;
  justificativa: string;
};

const SYS = `Você é um especialista na Classificação Brasileira de Ocupações (CBO 2002).
A partir dos dados de um candidato (escolaridade, cursos técnicos, experiência profissional, área desejada e habilidades),
sugira até 3 códigos CBO de 6 dígitos que melhor representem a ocupação principal do candidato.
Regras:
- Use SEMPRE códigos CBO 2002 reais de 6 dígitos (string numérica).
- Ordene da mais provável (1ª) para a menos (3ª).
- "confianca": "alta" quando há evidência clara e específica; "media" quando há sinais parciais; "baixa" quando há pouca informação.
- Justificativa curta (1-2 frases) citando o trecho do perfil que sustenta a escolha.
- Se não houver informação suficiente para nenhuma sugestão, devolva lista vazia.`;

const tool = {
  type: "function",
  function: {
    name: "registrar_sugestoes_cbo",
    description: "Registra de 0 a 3 sugestões de CBO para o candidato.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        sugestoes: {
          type: "array",
          maxItems: 3,
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              cbo_codigo: { type: "string", pattern: "^[0-9]{6}$" },
              cbo_titulo: { type: "string" },
              confianca: { type: "string", enum: ["alta", "media", "baixa"] },
              justificativa: { type: "string" },
            },
            required: ["cbo_codigo", "cbo_titulo", "confianca", "justificativa"],
          },
        },
      },
      required: ["sugestoes"],
    },
  },
};

async function classificar(perfil: string): Promise<SugestaoIA[]> {
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: SYS },
        { role: "user", content: perfil },
      ],
      tools: [tool],
      tool_choice: { type: "function", function: { name: "registrar_sugestoes_cbo" } },
    }),
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`AI ${resp.status}: ${txt.slice(0, 300)}`);
  }
  const data = await resp.json();
  const call = data?.choices?.[0]?.message?.tool_calls?.[0];
  if (!call?.function?.arguments) return [];
  try {
    const args = JSON.parse(call.function.arguments);
    return Array.isArray(args?.sugestoes) ? args.sugestoes.slice(0, 3) : [];
  } catch {
    return [];
  }
}

function montarPerfil(c: any): { texto: string; origem: string[] } {
  const origem: string[] = [];
  const linhas: string[] = [];
  if (c.escolaridade) { linhas.push(`Escolaridade: ${c.escolaridade}`); origem.push("escolaridade"); }
  if (c.area_atuacao_desejada) { linhas.push(`Área desejada: ${c.area_atuacao_desejada}`); origem.push("area_atuacao_desejada"); }
  if (c.cursos_tecnicos) { linhas.push(`Cursos técnicos: ${c.cursos_tecnicos}`); origem.push("cursos_tecnicos"); }
  if (c.curso_desejado) { linhas.push(`Curso desejado: ${c.curso_desejado}`); origem.push("curso_desejado"); }
  if (c.experiencia_profissional) { linhas.push(`Experiência: ${c.experiencia_profissional}`); origem.push("experiencia_profissional"); }
  if (Array.isArray(c.skills) && c.skills.length) { linhas.push(`Habilidades: ${c.skills.join(", ")}`); origem.push("skills"); }
  if (c.situacao_atual) linhas.push(`Situação atual: ${c.situacao_atual}`);
  return { texto: linhas.join("\n") || "(sem dados)", origem };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY ausente");

    // Autenticação: aceita (a) chamada do cron interno (header x-cron-key) OU (b) sessão de admin/secretaria.
    // A função apenas gera sugestões em candidato_cbo_sugestoes (não escreve em candidatos.cbo_codigo),
    // portanto pode ser invocada pelo cron sem credenciais sensíveis.
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const isCron = (req.headers.get("x-cron-key") || "") === "cron-internal";
    if (!isCron) {
      const authHeader = req.headers.get("Authorization") || "";
      const supaUser = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData } = await supaUser.auth.getUser();
      const userId = userData?.user?.id;
      if (!userId) return new Response(JSON.stringify({ error: "Não autenticado" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userId);
      const ok = (roles || []).some((r: any) => r.role === "admin" || r.role === "secretaria");
      if (!ok) return new Response(JSON.stringify({ error: "Acesso restrito" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => ({}));
    const limite = Math.min(Math.max(Number(body?.limite ?? 20), 1), 50);

    // 1) Candidatos sem CBO e sem QUALQUER sugestão prévia (evita conflito de unique key).
    //    Paginamos porque o default do PostgREST corta em 1000 linhas.
    const jaPend = new Set<string>();
    {
      const PAGE = 1000;
      let from = 0;
      while (true) {
        const { data, error } = await admin
          .from("candidato_cbo_sugestoes")
          .select("candidato_id")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        for (const r of data || []) jaPend.add((r as any).candidato_id);
        if (!data || data.length < PAGE) break;
        from += PAGE;
      }
    }

    const { data: cands, error: e1 } = await admin
      .from("candidatos")
      .select("id, nome_completo, escolaridade, cursos_tecnicos, experiencia_profissional, area_atuacao_desejada, curso_desejado, skills, situacao_atual")
      .eq("status", "ativo")
      .or("cbo_codigo.is.null,cbo_codigo.eq.")
      .order("criado_em", { ascending: false })
      .limit(limite + jaPend.size + 50);
    if (e1) throw e1;

    const alvos = (cands || []).filter((c: any) => !jaPend.has(c.id)).slice(0, limite);

    let processados = 0;
    let alta = 0, media = 0, baixa = 0;
    const erros: string[] = [];

    for (const c of alvos) {
      try {
        const { texto, origem } = montarPerfil(c);
        if (texto === "(sem dados)") continue;

        const sugs = await classificar(texto);
        if (!sugs.length) continue;

        // Valida e enriquece títulos contra cbos_ref (best-effort)
        const codigos = sugs.map((s) => s.cbo_codigo);
        const { data: refs } = await admin.from("cbos_ref").select("codigo, titulo").in("codigo", codigos);
        const refMap = new Map((refs || []).map((r: any) => [r.codigo, r.titulo]));

        const rows = sugs.map((s, i) => ({
          candidato_id: c.id,
          cbo_codigo: s.cbo_codigo,
          cbo_titulo: refMap.get(s.cbo_codigo) || s.cbo_titulo,
          prioridade: i + 1,
          confianca: s.confianca,
          justificativa: s.justificativa,
          origem_campos: origem.join(","),
          status: "pendente",
        }));

        const { error: eIns } = await admin.from("candidato_cbo_sugestoes").insert(rows);
        if (eIns) { erros.push(`${c.id}: ${eIns.message}`); continue; }

        processados++;
        if (rows[0].confianca === "alta") alta++;
        else if (rows[0].confianca === "media") media++;
        else baixa++;
      } catch (err: any) {
        erros.push(`${c.id}: ${err?.message || "erro"}`);
      }
    }

    return new Response(
      JSON.stringify({ processados, alta, media, baixa, erros: erros.slice(0, 10) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});