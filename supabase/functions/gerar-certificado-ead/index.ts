import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import { z } from "npm:zod@3.23.8";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supaUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await supaUser.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = z.object({ matricula_id: z.string().uuid() })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Payload inválido", details: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { matricula_id } = parsed.data;

    const supa = createClient(supabaseUrl, serviceKey);

    // Busca matrícula + dados
    const { data: mat, error: matErr } = await supa
      .from("ead_matriculas")
      .select("id, status, candidato:candidatos(id, nome_completo, user_id), curso:ead_cursos(id, titulo, carga_horaria_min)")
      .eq("id", matricula_id)
      .maybeSingle();

    if (matErr || !mat) {
      return new Response(JSON.stringify({ error: "Matrícula não encontrada" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Autorização: dono OU secretaria/admin
    const isOwner = (mat as any).candidato?.user_id === userData.user.id;
    if (!isOwner) {
      const { data: roles } = await supa.from("user_roles").select("role").eq("user_id", userData.user.id);
      const allowed = (roles ?? []).some((r: any) => r.role === "admin" || r.role === "secretaria");
      if (!allowed) {
        return new Response(JSON.stringify({ error: "Sem permissão" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (mat.status !== "concluido") {
      return new Response(JSON.stringify({ error: "Curso ainda não concluído" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Garante certificado
    let { data: cert } = await supa.from("ead_certificados").select("*").eq("matricula_id", matricula_id).maybeSingle();
    if (!cert) {
      const ins = await supa.from("ead_certificados").insert({ matricula_id }).select("*").single();
      cert = ins.data;
    }
    if (!cert) throw new Error("Falha ao criar certificado");

    // Gera PDF
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([842, 595]); // A4 paisagem
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await pdf.embedFont(StandardFonts.Helvetica);

    const { width, height } = page.getSize();
    const azul = rgb(0.10, 0.32, 0.46);
    const laranja = rgb(0.90, 0.49, 0.13);
    const cinza = rgb(0.30, 0.30, 0.30);

    // borda
    page.drawRectangle({ x: 20, y: 20, width: width - 40, height: height - 40, borderColor: azul, borderWidth: 3 });
    page.drawRectangle({ x: 30, y: 30, width: width - 60, height: height - 60, borderColor: laranja, borderWidth: 1 });

    const title = "CERTIFICADO DE CONCLUSÃO";
    const tw = font.widthOfTextAtSize(title, 28);
    page.drawText(title, { x: (width - tw) / 2, y: height - 100, size: 28, font, color: azul });

    const sub = "Hub Ipojuca · Plataforma de Capacitação";
    const sw = fontReg.widthOfTextAtSize(sub, 12);
    page.drawText(sub, { x: (width - sw) / 2, y: height - 125, size: 12, font: fontReg, color: cinza });

    const intro = "Certificamos que";
    const iw = fontReg.widthOfTextAtSize(intro, 14);
    page.drawText(intro, { x: (width - iw) / 2, y: height - 200, size: 14, font: fontReg, color: cinza });

    const nome = (mat as any).candidato?.nome_completo ?? "Aluno";
    const nw = font.widthOfTextAtSize(nome, 26);
    page.drawText(nome, { x: (width - nw) / 2, y: height - 240, size: 26, font, color: azul });

    const linha = "concluiu com aproveitamento o curso";
    const lw = fontReg.widthOfTextAtSize(linha, 14);
    page.drawText(linha, { x: (width - lw) / 2, y: height - 280, size: 14, font: fontReg, color: cinza });

    const curso = (mat as any).curso?.titulo ?? "Curso EAD";
    const cw = font.widthOfTextAtSize(curso, 20);
    page.drawText(curso, { x: (width - cw) / 2, y: height - 320, size: 20, font, color: laranja });

    const ch = (mat as any).curso?.carga_horaria_min ?? 0;
    const horas = Math.max(1, Math.round(ch / 60));
    const carga = `Carga horária: ${horas} hora(s)`;
    const carw = fontReg.widthOfTextAtSize(carga, 12);
    page.drawText(carga, { x: (width - carw) / 2, y: height - 350, size: 12, font: fontReg, color: cinza });

    const data = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
    page.drawText(`Emitido em ${data}`, { x: 80, y: 90, size: 11, font: fontReg, color: cinza });
    page.drawText(`Código de validação: ${cert.codigo}`, { x: 80, y: 72, size: 11, font, color: azul });

    page.drawLine({ start: { x: width - 280, y: 100 }, end: { x: width - 80, y: 100 }, thickness: 1, color: cinza });
    const assin = "Secretaria de Desenvolvimento Econômico";
    const aw = fontReg.widthOfTextAtSize(assin, 10);
    page.drawText(assin, { x: width - 80 - aw, y: 85, size: 10, font: fontReg, color: cinza });

    const bytes = await pdf.save();

    const path = `${cert.id}.pdf`;
    const { error: upErr } = await supa.storage.from("ead-certificados").upload(path, bytes, {
      contentType: "application/pdf", upsert: true,
    });
    if (upErr) throw upErr;

    await supa.from("ead_certificados").update({ pdf_url: path }).eq("id", cert.id);

    const { data: signed } = await supa.storage.from("ead-certificados").createSignedUrl(path, 60 * 60);

    return new Response(JSON.stringify({ url: signed?.signedUrl, codigo: cert.codigo, path }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message ?? String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});