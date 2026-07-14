import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";
import { rateLimit, clientKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const rl = rateLimit(`aprovar:${clientKey(req)}`, 30, 60_000);
    if (!rl.ok) return json({ error: "Too many requests", retryAfter: rl.retryAfter }, 429);

    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Não autorizado" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!);

    const { data: { user } } = await anon.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Não autenticado" }, 401);

    const { data: roles } = await svc.from("user_roles").select("role").eq("user_id", user.id);
    const ok = (roles || []).some((r: any) => r.role === "admin" || r.role === "secretaria");
    if (!ok) return json({ error: "Acesso negado" }, 403);

    const Body = z.object({
      cadastro_id: z.string().uuid(),
      overrides: z.record(z.string(), z.unknown()).optional(),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Payload inválido", details: parsed.error.flatten() }, 400);
    const { cadastro_id, overrides } = parsed.data;

    const { data: cad, error: ce } = await svc.from("cadastros_mutirao")
      .select("*").eq("id", cadastro_id).maybeSingle();
    if (ce || !cad) return json({ error: "Cadastro não encontrado" }, 404);
    if (cad.candidato_id) return json({ error: "Já exportado", candidato_id: cad.candidato_id }, 409);

    const d = { ...(cad.dados_extraidos || {}), ...(overrides || {}) };
    const placeholderUserId = crypto.randomUUID();
    const endereco = d.endereco || [cad.rua, cad.numero, cad.bairro, cad.cidade, cad.uf].filter(Boolean).join(", ");

    const { data: novo, error: ie } = await svc.from("candidatos").insert({
      user_id: placeholderUserId,
      nome_completo: d.nome_completo || cad.nome,
      email: d.email || cad.email,
      telefone: d.telefone || cad.telefone,
      como_chamar: d.como_chamar,
      data_nascimento: d.data_nascimento || null,
      sexo: d.sexo,
      endereco,
      escolaridade: d.escolaridade,
      cursos_tecnicos: d.cursos_tecnicos,
      experiencia_profissional: d.experiencia_profissional,
      area_atuacao_desejada: d.area_atuacao_desejada,
      skills: Array.isArray(d.skills) ? d.skills : null,
      idioma: d.idioma,
      cnh: d.cnh,
      situacao_atual: d.situacao_atual,
      is_pcd: !!d.is_pcd,
      canal_preferido: "whatsapp",
      status: "ativo",
      conta_ativa: false,
    }).select("id").single();
    if (ie) throw ie;

    await svc.from("cadastros_mutirao").update({
      status: "verificado",
      candidato_id: novo.id,
      verificado_em: new Date().toISOString(),
      verificado_por: user.id,
    }).eq("id", cadastro_id);

    return json({ ok: true, candidato_id: novo.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("aprovar-cadastro-mutirao", msg);
    return json({ error: msg }, 500);
  }
});