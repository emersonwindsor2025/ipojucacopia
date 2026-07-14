import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listarVagasTool from "./tools/listar-vagas";
import listarCandidatosTool from "./tools/listar-candidatos";
import listarEmpresasTool from "./tools/listar-empresas";

// Issuer must be the direct supabase.co host (RFC 8414 §3.3).
// Read the project ref from a Vite-inlined env literal to stay import-safe.
const projectRef =
  import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "hubconecta-mcp",
  title: "HubConecta MCP",
  version: "0.1.0",
  instructions:
    "Ferramentas de leitura da plataforma HubConecta. Use `listar_vagas`, `listar_candidatos` e `listar_empresas` para consultar dados visíveis ao usuário autenticado (RLS aplicada).",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listarVagasTool, listarCandidatosTool, listarEmpresasTool],
});