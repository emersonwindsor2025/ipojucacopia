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
  name: "listar_candidatos",
  title: "Listar candidatos",
  description:
    "Lista candidatos do HubConecta visíveis para o usuário autenticado (RLS aplicada). Filtro opcional por texto no nome.",
  inputSchema: {
    busca: z
      .string()
      .optional()
      .describe("Trecho do nome do candidato para filtrar (ilike)."),
    limite: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Número máximo de candidatos (padrão 20, máx 100)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ busca, limite }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Não autenticado" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("candidatos")
      .select("id,nome_completo,status,cidade,criado_em")
      .order("criado_em", { ascending: false })
      .limit(limite ?? 20);
    if (busca) query = query.ilike("nome_completo", `%${busca}%`);
    const { data, error } = await query;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { candidatos: data ?? [] },
    };
  },
});