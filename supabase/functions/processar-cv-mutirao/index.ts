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
    // Rate limit por IP (mitiga abuso do endpoint público)
    const rl = rateLimit(`processar-cv:${clientKey(req)}`, 20, 60_000);
    if (!rl.ok) return json({ error: "Muitas requisições. Tente novamente em alguns segundos." }, 429);

    const parsed = z.object({
      cadastro_id: z.string().uuid().optional(),
      protocolo: z.string().regex(/^[A-Z0-9]{4,20}$/i).optional(),
    }).refine((d) => !!d.cadastro_id || !!d.protocolo, { message: "cadastro_id ou protocolo obrigatório" })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "Payload inválido", details: parsed.error.flatten() }, 400);
    const cadastroId = parsed.data.cadastro_id;
    const protocolo = parsed.data.protocolo;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let query = supabase
      .from("cadastros_mutirao")
      .select("id, curriculo_url, extracao_status, nome, telefone, protocolo");
    query = cadastroId ? query.eq("id", cadastroId) : query.eq("protocolo", protocolo);
    const { data: cad, error: e1 } = await query.maybeSingle();
    if (e1 || !cad) return json({ error: "Cadastro não encontrado" }, 404);

    // Evita reprocessamento (anti-abuso de custo de IA)
    if (cad.extracao_status === "concluido" || cad.extracao_status === "processando") {
      return json({ ok: true, skipped: true, status: cad.extracao_status });
    }

    // Dispara SMS de confirmação server-side (com CRON_SECRET)
    try {
      const cronSecret = Deno.env.get("CRON_SECRET");
      if (cronSecret && cad.telefone && cad.protocolo) {
        await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/enviar-sms-confirmacao`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-cron-secret": cronSecret,
          },
          body: JSON.stringify({
            telefone: String(cad.telefone).replace(/\D/g, ""),
            nome: String(cad.nome || "").split(" ")[0],
            protocolo: cad.protocolo,
          }),
        });
      }
    } catch (e) {
      console.error("SMS falhou", e);
    }

    if (!cad.curriculo_url) return json({ error: "Sem currículo" }, 400);

    await supabase.from("cadastros_mutirao")
      .update({ extracao_status: "processando", extracao_erro: null })
      .eq("id", cad.id);

    // Download PDF
    const { data: file, error: dErr } = await supabase.storage
      .from("documentos-mutirao").download(cad.curriculo_url);
    if (dErr || !file) throw new Error("Falha ao baixar currículo: " + dErr?.message);

    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = ""; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    const base64 = btoa(bin);

    const KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!KEY) throw new Error("LOVABLE_API_KEY ausente");

    const ai = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "Você extrai dados estruturados de currículos brasileiros. Use null quando o campo não estiver presente. Chame extrair_curriculo uma vez." },
          { role: "user", content: [
            { type: "text", text: "Extraia os dados deste currículo:" },
            { type: "image_url", image_url: { url: `data:application/pdf;base64,${base64}` } },
          ] },
        ],
        tools: [{
          type: "function",
          function: {
            name: "extrair_curriculo",
            description: "Extrai dados do currículo",
            parameters: {
              type: "object",
              properties: {
                nome_completo: { type: ["string", "null"] },
                email: { type: ["string", "null"] },
                telefone: { type: ["string", "null"] },
                data_nascimento: { type: ["string", "null"] },
                sexo: { type: ["string", "null"] },
                endereco: { type: ["string", "null"] },
                escolaridade: { type: ["string", "null"] },
                cursos_tecnicos: { type: ["string", "null"] },
                experiencia_profissional: { type: ["string", "null"] },
                area_atuacao_desejada: { type: ["string", "null"] },
                skills: { type: "array", items: { type: "string" } },
                idioma: { type: ["string", "null"] },
                cnh: { type: ["string", "null"] },
                situacao_atual: { type: ["string", "null"] },
                is_pcd: { type: "boolean" },
                como_chamar: { type: ["string", "null"] },
              },
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "extrair_curriculo" } },
      }),
    });

    if (!ai.ok) {
      const t = await ai.text();
      throw new Error(`IA falhou (${ai.status}): ${t.slice(0, 200)}`);
    }
    const aiData = await ai.json();
    const tc = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!tc) throw new Error("IA não retornou dados");
    const dados = JSON.parse(tc.function.arguments);

    await supabase.from("cadastros_mutirao").update({
      dados_extraidos: dados,
      extracao_status: "concluido",
      extracao_erro: null,
    }).eq("id", cad.id);

    // Não retornar PII ao chamador — dados ficam apenas no banco (acessível via RLS)
    return json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    console.error("processar-cv-mutirao", msg);
    try {
      const { cadastro_id, protocolo } = await req.clone().json().catch(() => ({}));
      if (cadastro_id || protocolo) {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );
        let update = supabase.from("cadastros_mutirao")
          .update({ extracao_status: "erro", extracao_erro: msg.slice(0, 500) });
        update = cadastro_id ? update.eq("id", cadastro_id) : update.eq("protocolo", protocolo);
        await update;
      }
    } catch {
      // Melhor-esforço: falha aqui não bloqueia o fluxo principal
    }
    return json({ error: "Erro interno ao processar currículo. Tente novamente." }, 500);
  }
});