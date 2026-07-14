import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

// Edge Function: enriquecer-geo
// Geocodifica candidatos com geo_status='pendente' usando Nominatim (OpenStreetMap).
// Atualiza latitude, longitude, geom e geo_status via RPC set_candidato_geo.
// Respeita a política do Nominatim (1 req/seg) com delay entre chamadas.

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const UA = "HubIpojuca/1.0 (geocoding cron; contato via secretaria de desenvolvimento)";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function montarQueries(c: any): string[] {
  const cidade = c.cidade ? String(c.cidade) : "Ipojuca";
  const queries: string[] = [];
  // 1) Endereço completo
  if (c.endereco) {
    const p = [String(c.endereco), c.bairro, cidade, "PE", "Brasil"].filter(Boolean).join(", ");
    queries.push(p);
  }
  // 2) CEP + cidade
  if (c.cep) {
    const cep = String(c.cep).replace(/\D/g, "");
    if (cep.length === 8) queries.push(`${cep.slice(0,5)}-${cep.slice(5)}, ${cidade}, PE, Brasil`);
  }
  // 3) Bairro + cidade
  if (c.bairro) queries.push(`${c.bairro}, ${cidade}, PE, Brasil`);
  // 4) Só cidade (fallback centroide)
  queries.push(`${cidade}, PE, Brasil`);
  return Array.from(new Set(queries.filter((q) => q.length > 5)));
}

async function geocodar(q: string): Promise<{ lat: number; lng: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`;
  const resp = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "pt-BR" } });
  if (!resp.ok) throw new Error(`Nominatim ${resp.status}`);
  const arr = await resp.json();
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const lat = parseFloat(arr[0].lat);
  const lng = parseFloat(arr[0].lon);
  if (!isFinite(lat) || !isFinite(lng)) return null;
  return { lat, lng };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const isCron = (req.headers.get("x-cron-key") || "") === "cron-internal";
    if (!isCron) {
      const authHeader = req.headers.get("Authorization") || "";
      const supaUser = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData } = await supaUser.auth.getUser();
      const userId = userData?.user?.id;
      if (!userId) return new Response(JSON.stringify({ error: "Não autenticado" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userId);
      const ok = (roles || []).some((r: any) => r.role === "admin" || r.role === "secretaria");
      if (!ok) return new Response(JSON.stringify({ error: "Acesso restrito" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => ({}));
    const limite = Math.min(Math.max(Number(body?.limite ?? 20), 1), 30);

    const statusAlvo: string[] = Array.isArray(body?.status) && body.status.length
      ? body.status
      : ["pendente"];
    const { data: cands, error: e1 } = await admin
      .from("candidatos")
      .select("id, endereco, bairro, cidade, cep")
      .eq("status", "ativo")
      .in("geo_status", statusAlvo)
      .order("criado_em", { ascending: true })
      .limit(limite);
    if (e1) throw e1;

    let ok = 0, sem = 0, erro = 0;
    const detalhes: string[] = [];

    for (const c of (cands || [])) {
      const queries = montarQueries(c);
      if (queries.length === 0) {
        await admin.rpc("set_candidato_geo", { p_candidato_id: (c as any).id, p_lat: null, p_lng: null, p_status: "sem_endereco" });
        sem++;
        continue;
      }
      let achou: { lat: number; lng: number } | null = null;
      let houveErro = false;
      for (const q of queries) {
        try {
          const r = await geocodar(q);
          await sleep(1100); // política do Nominatim: 1 req/seg
          if (r) { achou = r; break; }
        } catch (err: any) {
          houveErro = true;
          detalhes.push(`${(c as any).id}: ${err?.message || "erro"}`);
          await sleep(1100);
        }
      }
      if (achou) {
        await admin.rpc("set_candidato_geo", { p_candidato_id: (c as any).id, p_lat: achou.lat, p_lng: achou.lng, p_status: "ok" });
        ok++;
      } else if (houveErro) {
        await admin.rpc("set_candidato_geo", { p_candidato_id: (c as any).id, p_lat: null, p_lng: null, p_status: "erro" });
        erro++;
      } else {
        await admin.rpc("set_candidato_geo", { p_candidato_id: (c as any).id, p_lat: null, p_lng: null, p_status: "nao_encontrado" });
        sem++;
      }
    }

    return new Response(
      JSON.stringify({ processados: (cands || []).length, ok, sem, erro, detalhes: detalhes.slice(0, 5) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});