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
    const rl = rateLimit(`cademp:${clientKey(req)}`, 30, 60_000);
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
      nome: z.string().trim().min(2).max(200),
      cnpj: z.string().trim().max(20).optional().nullable().or(z.literal("")),
      setor: z.string().trim().max(120).optional().nullable(),
      descricao: z.string().trim().max(2000).optional().nullable(),
      porte: z.string().max(40).optional().nullable(),
      natureza_juridica: z.string().max(40).optional().nullable(),
      regime_tributario: z.string().max(40).optional().nullable(),
      resp_nome: z.string().trim().max(150).optional().nullable(),
      resp_email: z.string().trim().email().max(255).optional().nullable().or(z.literal("")),
      resp_telefone: z.string().trim().max(30).optional().nullable(),
      resp_cargo: z.string().trim().max(80).optional().nullable(),
      endereco: z.string().max(300).optional().nullable(),
      bairro: z.string().max(120).optional().nullable(),
      distrito: z.string().max(120).optional().nullable(),
      cep: z.string().max(15).optional().nullable(),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Payload inválido", details: parsed.error.flatten() }, 400);
    const d = parsed.data;

    // Anti-duplicata por CNPJ
    if (d.cnpj) {
      const cnpjNorm = d.cnpj.replace(/\D/g, "");
      if (cnpjNorm.length > 0) {
        const { data: dup } = await svc.from("empresas")
          .select("id, nome")
          .eq("cnpj", d.cnpj)
          .limit(1)
          .maybeSingle();
        if (dup) return json({ error: "Já existe empresa com este CNPJ", empresa_id: dup.id }, 409);
      }
    }

    const placeholderUserId = crypto.randomUUID();

    const { data: nova, error: ie } = await svc.from("empresas").insert({
      user_id: placeholderUserId,
      nome: d.nome,
      cnpj: d.cnpj || null,
      setor: d.setor || null,
      descricao: d.descricao || null,
      porte: d.porte || null,
      natureza_juridica: d.natureza_juridica || null,
      regime_tributario: d.regime_tributario || null,
      conta_ativa: false,
    } as any).select("id").single();
    if (ie) throw ie;

    const promises: Promise<any>[] = [];
    if (d.resp_nome) {
      promises.push(svc.from("empresa_responsavel").insert({
        empresa_id: nova.id,
        nome: d.resp_nome,
        cargo: d.resp_cargo || null,
        telefone: d.resp_telefone || null,
        email: d.resp_email || null,
      } as any));
    }
    if (d.endereco || d.bairro || d.distrito || d.cep) {
      promises.push(svc.from("empresa_localizacao").insert({
        empresa_id: nova.id,
        endereco: d.endereco || null,
        bairro: d.bairro || null,
        distrito: d.distrito || null,
        cep: d.cep || null,
      } as any));
    }
    await Promise.all(promises);

    await svc.from("audit_log").insert({
      user_id: user.id,
      acao: "cadastro_empresa_secretaria",
      tabela: "empresas",
      registro_id: nova.id,
      dados_novos: d as any,
    });

    return json({ ok: true, empresa_id: nova.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("cadastrar-empresa-secretaria", msg);
    return json({ error: msg }, 500);
  }
});