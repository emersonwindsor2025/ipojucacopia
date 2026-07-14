import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const VALID_ROLES = ["admin", "secretaria", "atendente", "empresa", "candidato"] as const;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Não autorizado" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = auth.replace("Bearer ", "");

    // Validate user JWT using anon client (service-role client rejects user tokens with "missing sub claim")
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: userErr } = await anon.auth.getUser(token);
    if (userErr || !user) {
      console.error("auth getUser failed", userErr?.message);
      return json({ error: "Não autenticado" }, 401);
    }

    const { data: roles } = await svc.from("user_roles").select("role").eq("user_id", user.id);
    const isAdmin = (roles || []).some((r: any) => r.role === "admin");
    if (!isAdmin) return json({ error: "Acesso negado — apenas admin" }, 403);

    const Body = z.object({
      action: z.enum(["list", "create", "update_roles", "reset_password", "delete", "send_recovery"]),
      user_id: z.string().uuid().optional(),
      email: z.string().email().max(255).optional(),
      password: z.string().min(6).max(72).optional(),
      nome: z.string().max(200).optional(),
      new_roles: z.array(z.enum(VALID_ROLES)).optional(),
      search: z.string().max(120).optional(),
      page: z.number().int().min(1).optional(),
      per_page: z.number().int().min(1).max(200).optional(),
    });
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Payload inválido", details: parsed.error.flatten() }, 400);
    const d = parsed.data;

    const logAudit = async (acao: string, registroId: string | null, dados: any) => {
      try {
        await svc.from("audit_log").insert({
          user_id: user.id,
          acao,
          tabela: "auth.users",
          registro_id: registroId,
          dados_novos: dados,
        });
      } catch (_) { /* noop */ }
    };

    if (d.action === "list") {
      const page = d.page ?? 1;
      const perPage = d.per_page ?? 100;
      const { data: list, error } = await svc.auth.admin.listUsers({ page, perPage });
      if (error) throw error;

      let users = list.users;
      if (d.search) {
        const q = d.search.toLowerCase();
        users = users.filter((u: any) =>
          (u.email || "").toLowerCase().includes(q) ||
          (u.user_metadata?.nome || "").toLowerCase().includes(q) ||
          (u.phone || "").includes(q)
        );
      }

      const ids = users.map((u: any) => u.id);
      const { data: allRoles } = await svc.from("user_roles").select("user_id, role").in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
      const rolesByUser: Record<string, string[]> = {};
      (allRoles || []).forEach((r: any) => {
        rolesByUser[r.user_id] = [...(rolesByUser[r.user_id] || []), r.role];
      });

      const enriched = users.map((u: any) => ({
        id: u.id,
        email: u.email,
        phone: u.phone,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        email_confirmed_at: u.email_confirmed_at,
        banned_until: u.banned_until,
        nome: u.user_metadata?.nome || u.user_metadata?.full_name || null,
        roles: rolesByUser[u.id] || [],
      }));

      return json({ ok: true, users: enriched, total: list.total ?? enriched.length });
    }

    if (d.action === "create") {
      if (!d.email || !d.password) return json({ error: "email e password obrigatórios" }, 400);
      const roles_to_assign = d.new_roles && d.new_roles.length ? d.new_roles : ["candidato" as const];

      const { data: created, error } = await svc.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
        user_metadata: { nome: d.nome || null },
      });
      if (error) throw error;
      const newUserId = created.user!.id;

      const rows = roles_to_assign.map((r) => ({ user_id: newUserId, role: r }));
      // Upsert para não colidir com o trigger on_auth_user_created_role,
      // que já insere 'candidato' automaticamente ao criar o usuário.
      const { error: re } = await svc
        .from("user_roles")
        .upsert(rows as any, { onConflict: "user_id,role", ignoreDuplicates: true });
      if (re) throw re;

      // Se o admin NÃO selecionou 'candidato', remove o papel inserido pelo trigger.
      if (!roles_to_assign.includes("candidato" as any)) {
        await svc.from("user_roles").delete().eq("user_id", newUserId).eq("role", "candidato");
      }

      await logAudit("admin_user_create", newUserId, { email: d.email, roles: roles_to_assign, nome: d.nome });
      return json({ ok: true, user_id: newUserId });
    }

    if (d.action === "update_roles") {
      if (!d.user_id || !d.new_roles) return json({ error: "user_id e new_roles obrigatórios" }, 400);

      if (d.user_id === user.id && !d.new_roles.includes("admin")) {
        return json({ error: "Você não pode remover o seu próprio papel de admin" }, 400);
      }

      await svc.from("user_roles").delete().eq("user_id", d.user_id);
      if (d.new_roles.length) {
        const rows = d.new_roles.map((r) => ({ user_id: d.user_id!, role: r }));
        const { error } = await svc.from("user_roles").insert(rows as any);
        if (error) throw error;
      }

      await logAudit("admin_user_update_roles", d.user_id, { new_roles: d.new_roles });
      return json({ ok: true });
    }

    if (d.action === "reset_password") {
      if (!d.user_id || !d.password) return json({ error: "user_id e password obrigatórios" }, 400);
      const { error } = await svc.auth.admin.updateUserById(d.user_id, { password: d.password });
      if (error) throw error;
      await logAudit("admin_user_reset_password", d.user_id, {});
      return json({ ok: true });
    }

    if (d.action === "send_recovery") {
      let email = d.email;
      if (!email && d.user_id) {
        const { data: u, error: ge } = await svc.auth.admin.getUserById(d.user_id);
        if (ge) throw ge;
        email = u?.user?.email ?? undefined;
      }
      if (!email) return json({ error: "email obrigatório" }, 400);
      const redirectTo = `${req.headers.get("origin") || ""}/reset-password`;
      const { error } = await svc.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      await logAudit("admin_user_send_recovery", d.user_id ?? null, { email });
      return json({ ok: true });
    }

    if (d.action === "delete") {
      if (!d.user_id) return json({ error: "user_id obrigatório" }, 400);
      if (d.user_id === user.id) return json({ error: "Você não pode excluir a si mesmo" }, 400);

      await svc.from("user_roles").delete().eq("user_id", d.user_id);
      const { error } = await svc.auth.admin.deleteUser(d.user_id);
      if (error) throw error;
      await logAudit("admin_user_delete", d.user_id, {});
      return json({ ok: true });
    }

    return json({ error: "Ação desconhecida" }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("admin-gestao-usuarios", msg);
    return json({ error: msg }, 500);
  }
});