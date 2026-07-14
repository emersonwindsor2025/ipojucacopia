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
    const rl = rateLimit(`autoempresa:${clientKey(req)}`, 10, 60_000);
    if (!rl.ok) return json({ error: "Muitas tentativas. Tente novamente em instantes.", retryAfter: rl.retryAfter }, 429);

    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const Body = z.object({
      email: z.string().trim().email().max(255),
      password: z.string().min(6).max(72),
      nome: z.string().trim().min(2).max(200),
      cnpj: z.string().trim().max(20).optional().nullable().or(z.literal("")),
      setor: z.string().trim().max(120).optional().nullable(),
      porte: z.string().max(40).optional().nullable(),
      descricao: z.string().trim().max(2000).optional().nullable(),
      resp_nome: z.string().trim().max(150).optional().nullable(),
      resp_telefone: z.string().trim().max(30).optional().nullable(),
      resp_cargo: z.string().trim().max(80).optional().nullable(),
      endereco: z.string().max(300).optional().nullable(),
      bairro: z.string().max(120).optional().nullable(),
      distrito: z.string().max(120).optional().nullable(),
      cep: z.string().max(15).optional().nullable(),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Dados inválidos", details: parsed.error.flatten() }, 400);
    const d = parsed.data;

    // Anti-duplicata CNPJ
    if (d.cnpj) {
      const { data: dup } = await svc.from("empresas").select("id").eq("cnpj", d.cnpj).maybeSingle();
      if (dup) return json({ error: "Já existe uma empresa cadastrada com este CNPJ. Faça login ou solicite acesso." }, 409);
    }

    // Criar usuário
    const { data: created, error: ce } = await svc.auth.admin.createUser({
      email: d.email,
      password: d.password,
      email_confirm: true,
      user_metadata: { tipo: "empresa", nome_empresa: d.nome },
    });
    if (ce || !created.user) {
      const msg = ce?.message || "Não foi possível criar conta";
      const status = /already|exists|registered/i.test(msg) ? 409 : 400;
      return json({ error: status === 409 ? "Este e-mail já está cadastrado. Faça login." : msg }, status);
    }
    const userId = created.user.id;

    // Empresa
    const { data: nova, error: ie } = await svc.from("empresas").insert({
      user_id: userId,
      nome: d.nome,
      cnpj: d.cnpj || null,
      setor: d.setor || null,
      descricao: d.descricao || null,
      porte: d.porte || null,
      conta_ativa: true,
    } as any).select("id").single();
    if (ie) {
      await svc.auth.admin.deleteUser(userId);
      throw ie;
    }

    // Role empresa
    await svc.from("user_roles").insert({ user_id: userId, role: "empresa" } as any);

    // Dados complementares
    const promises: Promise<any>[] = [];
    if (d.resp_nome) {
      promises.push(svc.from("empresa_responsavel").insert({
        empresa_id: nova.id,
        nome: d.resp_nome,
        cargo: d.resp_cargo || null,
        telefone: d.resp_telefone || null,
        email: d.email,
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
      user_id: userId,
      acao: "auto_cadastro_empresa",
      tabela: "empresas",
      registro_id: nova.id,
      dados_novos: { nome: d.nome, cnpj: d.cnpj, setor: d.setor } as any,
    });

    return json({ ok: true, empresa_id: nova.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("auto-cadastro-empresa", msg);
    return json({ error: "Erro interno ao processar cadastro. Tente novamente." }, 500);
  }
});