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
    const rl = rateLimit(`cadcand:${clientKey(req)}`, 30, 60_000);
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
      nome_completo: z.string().trim().min(2).max(150),
      como_chamar: z.string().trim().max(80).optional().nullable(),
      email: z.string().trim().email().max(255).optional().nullable().or(z.literal("")),
      telefone: z.string().trim().min(8).max(30),
      telefone_secundario: z.string().trim().max(30).optional().nullable().or(z.literal("")),
      data_nascimento: z.string().optional().nullable().or(z.literal("")),
      sexo: z.string().max(30).optional().nullable(),
      endereco: z.string().max(300).optional().nullable(),
      numero: z.string().max(20).optional().nullable(),
      complemento: z.string().max(120).optional().nullable(),
      bairro: z.string().max(120).optional().nullable(),
      cidade: z.string().max(120).optional().nullable(),
      estado: z.string().max(2).optional().nullable(),
      cep: z.string().max(15).optional().nullable(),
      escolaridade: z.string().max(60).optional().nullable(),
      area_atuacao_desejada: z.string().max(120).optional().nullable(),
      cbo_codigo: z.string().max(10).optional().nullable(),
      cbo_titulo: z.string().max(200).optional().nullable(),
      experiencia_profissional: z.string().max(2000).optional().nullable(),
      cursos_tecnicos: z.string().max(500).optional().nullable(),
      situacao_atual: z.string().max(60).optional().nullable(),
      is_pcd: z.boolean().optional(),
      cnh: z.string().max(10).optional().nullable(),
      cpf: z.string().trim().min(11).max(20),
      canal_preferido: z.enum(["whatsapp", "sms", "email"]).optional(),
      origem_cadastro: z.string().max(40).optional().nullable(),
      acao_mutirao_id: z.string().uuid().optional().nullable(),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Payload inválido", details: parsed.error.flatten() }, 400);
    const d = parsed.data;

    // Normaliza e valida CPF (obrigatório)
    const cpfNorm = (d.cpf || "").replace(/\D/g, "");
    if (cpfNorm.length !== 11) {
      return json({ error: "CPF é obrigatório e deve ter 11 dígitos" }, 400);
    }
    {
      const { data: dupCpf } = await svc.from("candidatos")
        .select("id, nome_completo")
        .eq("cpf", cpfNorm)
        .limit(1)
        .maybeSingle();
      if (dupCpf) return json({ error: "Já existe candidato com este CPF", candidato_id: dupCpf.id }, 409);
    }

    // Anti-duplicata por telefone (mesma lógica do fluxo Mutirão)
    const telNorm = d.telefone.replace(/\D/g, "");
    if (telNorm.length >= 8) {
      const { data: dup } = await svc.from("candidatos")
        .select("id, nome_completo")
        .ilike("telefone", `%${telNorm.slice(-9)}%`)
        .limit(1)
        .maybeSingle();
      if (dup) return json({ error: "Já existe candidato com este telefone", candidato_id: dup.id }, 409);
    }

    const placeholderUserId = crypto.randomUUID();

    const { data: novo, error: ie } = await svc.from("candidatos").insert({
      user_id: placeholderUserId,
      nome_completo: d.nome_completo,
      como_chamar: d.como_chamar || null,
      email: d.email || null,
      telefone: d.telefone,
      telefone_secundario: d.telefone_secundario || null,
      data_nascimento: d.data_nascimento || null,
      sexo: d.sexo || null,
      endereco: d.endereco || null,
      numero: d.numero || null,
      complemento: d.complemento || null,
      bairro: d.bairro || null,
      cidade: d.cidade || null,
      estado: d.estado ? d.estado.toUpperCase() : null,
      cep: d.cep ? d.cep.replace(/\D/g, "").slice(0, 8) : null,
      escolaridade: d.escolaridade || null,
      area_atuacao_desejada: d.area_atuacao_desejada || null,
      cbo_codigo: d.cbo_codigo || null,
      cbo_titulo: d.cbo_titulo || null,
      experiencia_profissional: d.experiencia_profissional || null,
      cursos_tecnicos: d.cursos_tecnicos || null,
      situacao_atual: d.situacao_atual || null,
      is_pcd: !!d.is_pcd,
      cnh: d.cnh || null,
      cpf: cpfNorm || null,
      canal_preferido: d.canal_preferido || "whatsapp",
      origem_cadastro: d.origem_cadastro || null,
      acao_mutirao_id: d.acao_mutirao_id || null,
      status: "ativo",
      conta_ativa: false,
    }).select("id").single();
    if (ie) throw ie;

    await svc.from("audit_log").insert({
      user_id: user.id,
      acao: "cadastro_candidato_secretaria",
      tabela: "candidatos",
      registro_id: novo.id,
      dados_novos: d as any,
    });

    return json({ ok: true, candidato_id: novo.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("cadastrar-candidato-secretaria", msg);
    return json({ error: msg }, 500);
  }
});