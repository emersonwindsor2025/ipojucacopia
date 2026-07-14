import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: uErr } = await userClient.auth.getUser();
    if (uErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    let body: any = {};
    if (req.method === "POST") {
      try { body = await req.json(); } catch { body = {}; }
    }
    const param = (k: string) => body?.[k] ?? url.searchParams.get(k);
    const type = param("type") ?? "acessos";

    if (type === "acessos") {
      const page = Number(param("page") ?? "1");
      const perPage = Math.min(Number(param("perPage") ?? "100"), 200);
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
      if (error) throw error;
      const ids = data.users.map((u) => u.id);
      const { data: rolesRows } = await admin
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", ids);
      const rolesMap = new Map<string, string[]>();
      (rolesRows ?? []).forEach((r: any) => {
        const arr = rolesMap.get(r.user_id) ?? [];
        arr.push(r.role);
        rolesMap.set(r.user_id, arr);
      });
      const users = data.users.map((u) => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        confirmed_at: u.confirmed_at,
        roles: rolesMap.get(u.id) ?? [],
      }));
      users.sort((a, b) => {
        const ta = a.last_sign_in_at ? new Date(a.last_sign_in_at).getTime() : 0;
        const tb = b.last_sign_in_at ? new Date(b.last_sign_in_at).getTime() : 0;
        return tb - ta;
      });
      return new Response(JSON.stringify({ users, page, perPage }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (type === "trilha") {
      const limit = Math.min(Number(param("limit") ?? "200"), 500);
      const tabela = param("tabela");
      const acao = param("acao");
      const userId = param("user_id");
      let q = admin.from("audit_log").select("*").order("criado_em", { ascending: false }).limit(limit);
      if (tabela) q = q.eq("tabela", tabela);
      if (acao) q = q.eq("acao", acao);
      if (userId) q = q.eq("user_id", userId);
      const { data: rows, error } = await q;
      if (error) throw error;
      const ids = Array.from(new Set((rows ?? []).map((r: any) => r.user_id).filter(Boolean)));
      const emails: Record<string, string> = {};
      for (const id of ids) {
        const { data: ures } = await admin.auth.admin.getUserById(id as string);
        if (ures?.user?.email) emails[id as string] = ures.user.email;
      }
      const enriched = (rows ?? []).map((r: any) => ({ ...r, email: r.user_id ? emails[r.user_id] : null }));
      return new Response(JSON.stringify({ rows: enriched }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid type" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});