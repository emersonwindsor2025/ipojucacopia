import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export default defineTool({
  name: "listar_vagas",
  title: "Listar vagas",
  description:
    "Lista as vagas do HubConecta visíveis para o usuário autenticado (RLS aplicada). Suporta filtro opcional por status e limite.",
  inputSchema: {
    status: z
      .string()
      .optional()
      .describe("Filtra pelo status da vaga (ex.: 'aberta', 'fechada')."),
    limite: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Número máximo de vagas a retornar (padrão 20, máx 100)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limite }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("vagas")
      .select("id,titulo,status,empresa_id,criado_em")
      .order("criado_em", { ascending: false })
      .limit(limite ?? 20);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { vagas: data ?? [] },
    };
  },
});