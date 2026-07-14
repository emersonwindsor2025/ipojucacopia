import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";
import { rateLimit, clientKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), {
    status: s,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const MOTIVOS = [
  "Busca por emprego",
  "Orientação profissional",
  "Atualização cadastral",
  "Qualificação / cursos",
  "Informação sobre vagas",
  "Apoio a empreendedor",
  "Outros",
] as const;

const ENCAMINHAMENTOS = [
  "Indicação a vaga",
  "Inscrição em qualificação",
  "Atualização de cadastro",
  "Encaminhamento ao SINE",
  "Orientação realizada",
  "Agendamento de retorno",
] as const;

const CONFIANCAS = ["alta", "media", "baixa"] as const;

function stripFences(s: string): string {
  return s
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

function extractJson(s: string): any | null {
  const cleaned = stripFences(s);
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const i = cleaned.indexOf("{");
    const j = cleaned.lastIndexOf("}");
    if (i >= 0 && j > i) {
      try {
        return JSON.parse(cleaned.slice(i, j + 1));
      } catch (_) {
        return null;
      }
    }
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  try {
    // AuthN: exigir JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Não autorizado" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const svcKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const anon = createClient(url, anonKey);
    const { data: { user }, error: authErr } = await anon.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authErr || !user) return json({ error: "Não autorizado" }, 401);

    // AuthZ: apenas atendente/secretaria/admin
    const svc = createClient(url, svcKey);
    const { data: rolesRows } = await svc.from("user_roles").select("role").eq("user_id", user.id);
    const roles = (rolesRows || []).map((r: any) => r.role);
    const allowed = roles.some((r: string) => ["atendente", "secretaria", "admin"].includes(r));
    if (!allowed) return json({ error: "Acesso negado" }, 403);

    // Rate limit por usuário
    const rl = rateLimit(`classificar:${user.id}:${clientKey(req)}`, 30, 60_000);
    if (!rl.ok) return json({ error: "Muitas requisições. Aguarde alguns segundos." }, 429);

    const parsed = z.object({ relato: z.string().trim().min(8).max(2000) })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Relato inválido (8 a 2000 caracteres)" }, 400);
    const relato = parsed.data.relato;

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      console.error("ANTHROPIC_API_KEY ausente");
      return json({ erro: true }, 200);
    }

    const userPrompt = `Você é um classificador de atendimentos do serviço público de emprego.
Analise o relato abaixo e retorne SOMENTE um objeto JSON válido (sem markdown, sem cercas, sem texto adicional) com EXATAMENTE estes campos:

- "resumo": frase objetiva resumindo o atendimento, com no MÁXIMO 18 palavras.
- "motivo": exatamente UM destes valores: ${JSON.stringify(MOTIVOS)}.
- "encaminhamento": exatamente UM destes valores: ${JSON.stringify(ENCAMINHAMENTOS)}.
- "confianca": "alta", "media" ou "baixa" — sua confiança na classificação.

RELATO:
"""${relato}"""

Responda APENAS o JSON.`;

    let resp: Response;
    try {
      resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
    } catch (e) {
      console.error("Falha de rede Anthropic", e);
      return json({ erro: true }, 200);
    }

    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      console.error("Anthropic erro", resp.status, txt);
      return json({ erro: true }, 200);
    }

    const data = await resp.json().catch(() => null);
    const text: string =
      data?.content?.find?.((c: any) => c?.type === "text")?.text ??
      data?.content?.[0]?.text ??
      "";

    const parsed = extractJson(text);
    if (!parsed || typeof parsed !== "object") {
      console.error("Resposta não-JSON da IA:", text);
      return json({ erro: true }, 200);
    }

    const resumo =
      typeof parsed.resumo === "string" && parsed.resumo.trim().length > 0
        ? parsed.resumo.trim().split(/\s+/).slice(0, 18).join(" ")
        : relato.split(/\s+/).slice(0, 18).join(" ");

    const motivo = (MOTIVOS as readonly string[]).includes(parsed.motivo)
      ? parsed.motivo
      : "Outros";

    const encaminhamento = (ENCAMINHAMENTOS as readonly string[]).includes(parsed.encaminhamento)
      ? parsed.encaminhamento
      : "Orientação realizada";

    const confianca = (CONFIANCAS as readonly string[]).includes(parsed.confianca)
      ? parsed.confianca
      : "baixa";

    return json({ resumo, motivo, encaminhamento, confianca }, 200);
  } catch (e) {
    console.error("classificar-atendimento erro inesperado", e);
    return json({ erro: true }, 200);
  }
});