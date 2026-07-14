import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonResponse({ error: "Não autorizado" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify user
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) return jsonResponse({ error: "Usuário não autenticado" }, 401);

    // Role guard: only secretaria/admin can use bulk CV import (returns PII from candidatos)
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    const allowed = (roles || []).some(
      (r: { role: string }) => r.role === "secretaria" || r.role === "admin"
    );
    if (!allowed) return jsonResponse({ error: "Acesso negado" }, 403);

    const formData = await req.formData();
    const ALLOWED = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];

    // Aceita 1 arquivo ("file") ou múltiplos ("files" — várias páginas/fotos do MESMO currículo)
    const multi = formData.getAll("files").filter((v): v is File => v instanceof File);
    const single = formData.get("file");
    const files: File[] = multi.length > 0
      ? multi
      : (single instanceof File ? [single] : []);

    if (files.length === 0) {
      return jsonResponse({ error: "Envie ao menos um PDF ou imagem (JPG, PNG, WEBP) do currículo" }, 400);
    }
    if (files.length > 10) {
      return jsonResponse({ error: "Máximo de 10 páginas/imagens por currículo" }, 400);
    }
    for (const f of files) {
      if (!ALLOWED.includes(f.type)) {
        return jsonResponse({ error: `Tipo inválido: ${f.name}. Use PDF ou imagem (JPG, PNG, WEBP).` }, 400);
      }
    }

    // Prepara base64 + upload de cada arquivo
    const prepared: { file: File; base64: string; path: string | null }[] = [];
    let firstPath: string | null = null;
    for (const f of files) {
      const buf = await f.arrayBuffer();
      const b64 = btoa(
        new Uint8Array(buf).reduce((d, byte) => d + String.fromCharCode(byte), "")
      );
      const path = `${user.id}/${Date.now()}_${f.name}`;
      const { error: upErr } = await supabase.storage
        .from("curriculos")
        .upload(path, new Uint8Array(buf), { contentType: f.type, upsert: false });
      if (upErr) console.error("Upload error:", upErr);
      const savedPath = upErr ? null : path;
      if (!firstPath && savedPath) firstPath = savedPath;
      prepared.push({ file: f, base64: b64, path: savedPath });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!GEMINI_API_KEY && !LOVABLE_API_KEY) {
      return jsonResponse({ error: "Nenhuma chave de IA configurada (GEMINI_API_KEY ou LOVABLE_API_KEY)" }, 500);
    }

    // ============================================================
    // Chamada ÚNICA — Gemini API direta (tier gratuito)
    // OCR + extração estruturada em uma só requisição
    // ============================================================
    const systemInstruction = `Você é um extrator EXAUSTIVO de dados de currículos brasileiros (PDFs ou fotos). O arquivo pode conter UM ou VÁRIOS currículos.

REGRA CRÍTICA: Capture TODA informação visível no(s) documento(s). Leia cabeçalho, corpo, rodapé, todas as páginas, todas as seções (dados pessoais, formação, experiência, cursos, habilidades, idiomas, objetivos). NUNCA retorne apenas nome/email/telefone — se preencher só 2-3 campos, está errado.

Chame a função "extrair_curriculos" uma única vez com o array de todos os candidatos encontrados.

Regras por campo:
- Strings vazias quando a informação não existe. Nunca invente dados.
- cpf: OBRIGATÓRIO sempre que aparecer no currículo. Extraia somente os 11 dígitos (sem pontos, traços ou máscara). Se o currículo não trouxer CPF, deixe vazio — a Secretaria completa manualmente.
- telefone: número PRINCIPAL de contato. Se o currículo tiver DOIS números diferentes (ex: celular + fixo, ou dois celulares), coloque o primeiro/principal em "telefone" e o segundo em "telefone_secundario". Não duplique o mesmo número nos dois campos.
- Para TEXTO LONGO (experiencia_profissional, cursos_tecnicos, endereco): inclua TODO o conteúdo, não resuma.
- data_nascimento: formato YYYY-MM-DD.
- sexo: "masculino" ou "feminino".
- ENDEREÇO DETALHADO — retorne SEPARADAMENTE cada componente. O motor de georreferenciamento depende dessa granularidade:
  - endereco: APENAS o logradouro (ex: "Rua das Flores", "Avenida Beira Mar"). NÃO inclua número, bairro, cidade ou CEP aqui.
  - numero: APENAS o número do imóvel (ex: "123", "s/n"). Vazio se não aparecer.
  - complemento: APENAS complemento (ex: "Apto 302", "Bloco B", "Casa 2", ponto de referência). Vazio se não houver.
  - bairro: APENAS o nome do bairro (ex: "Boa Viagem", "Suape").
  - cidade: APENAS o nome da cidade (ex: "Ipojuca", "Recife").
  - estado: SIGLA da UF em 2 letras maiúsculas (ex: "PE", "SP"). Deduza pelo CEP/DDD/contexto quando não estiver escrito.
  - cep: formato 00000-000. Se vier só 8 dígitos, formate. Se não houver, deixe vazio.
- bairro: extraia SEMPRE que aparecer no currículo, mesmo que o endereço completo esteja incompleto. Use o nome do bairro tal como escrito.
- cidade: extraia SEMPRE. Se o currículo não disser explicitamente, infira pelo CEP, pelo DDD do telefone ou pelo contexto (ex: "Suape" → Ipojuca/PE). Nunca deixe vazio se houver qualquer pista.
- IMPORTANTE: logradouro, número, bairro, cidade, UF e CEP alimentam o motor de georreferenciamento e o matching por CBO/localidade — trate-os como campos críticos, não opcionais.
- escolaridade: fundamental | medio | tecnico | superior_incompleto | superior_completo | pos_graduacao | mestrado | doutorado.
- cursos_tecnicos: TODOS com instituição e ano.
- experiencia_profissional: TEXTO LONGO com TODAS empresas, cargos, períodos e responsabilidades. Quebras de linha entre experiências. Este campo alimenta a classificação automática de CBO — preserve cargos exatos e termos técnicos.
- area_atuacao_desejada: extraia do objetivo profissional ou do último cargo. Crítico para sugestão de CBO.
- skills: array generoso com habilidades técnicas e comportamentais.
- situacao_atual: desempregado | empregado_buscando | empregado | estudante | empreendedor.
- horarios_preferidos: array de manha/tarde/noite/comercial/integral.
- canais_preferidos: array de whatsapp/email/telefone/sms.`;

    const parts: any[] = [
      {
        text: files.length > 1
          ? `Analise TODAS as ${files.length} páginas/imagens abaixo (mesmo(s) currículo(s)) e extraia TODOS os campos chamando a função extrair_curriculos. Múltiplos currículos diferentes devem virar entradas separadas no array.`
          : "Analise o documento abaixo e extraia TODOS os campos chamando a função extrair_curriculos.",
      },
      ...prepared.map((p) => ({
        inline_data: { mime_type: p.file.type, data: p.base64 },
      })),
    ];

    const functionDeclaration = {
      name: "extrair_curriculos",
      description: "Extrai dados estruturados de um ou mais currículos brasileiros",
      parameters: {
        type: "object",
        properties: {
          candidatos: {
            type: "array",
            items: {
              type: "object",
              properties: {
                nome_completo: { type: "string" },
                cpf: { type: "string", description: "Apenas os 11 dígitos, sem máscara. Vazio se o currículo não trouxer CPF." },
                email: { type: "string" },
                telefone: { type: "string" },
                telefone_secundario: { type: "string", description: "Segundo número de telefone, se o currículo listar mais de um. Deixe vazio se houver apenas um número." },
                data_nascimento: { type: "string", description: "YYYY-MM-DD" },
                sexo: { type: "string" },
                endereco: { type: "string", description: "Apenas o logradouro (rua/avenida), sem número/bairro/cidade." },
                numero: { type: "string", description: "Apenas o número do imóvel, ou 's/n'." },
                complemento: { type: "string", description: "Complemento ou ponto de referência." },
                bairro: { type: "string" },
                cidade: { type: "string" },
                estado: { type: "string", description: "UF em 2 letras maiúsculas (ex: PE)." },
                cep: { type: "string" },
                escolaridade: { type: "string" },
                cursos_tecnicos: { type: "string" },
                experiencia_profissional: { type: "string" },
                area_atuacao_desejada: { type: "string" },
                skills: { type: "array", items: { type: "string" } },
                idioma: { type: "string" },
                cnh: { type: "string" },
                situacao_atual: { type: "string" },
                is_pcd: { type: "boolean" },
                como_chamar: { type: "string" },
                curso_desejado: { type: "string" },
                interesse_curso: { type: "boolean" },
                quer_empreender: { type: "boolean" },
                tem_mei: { type: "boolean" },
                horarios_preferidos: { type: "array", items: { type: "string", enum: ["manha","tarde","noite","comercial","integral"] } },
                canais_preferidos: { type: "array", items: { type: "string", enum: ["whatsapp","email","telefone","sms"] } },
              },
              required: ["nome_completo"],
            },
          },
        },
        required: ["candidatos"],
      },
    };

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts }],
      tools: [{ functionDeclarations: [functionDeclaration] }],
      toolConfig: {
        functionCallingConfig: {
          mode: "ANY",
          allowedFunctionNames: ["extrair_curriculos"],
        },
      },
      generationConfig: { temperature: 0.1 },
    });

    // Tenta Gemini direto UMA vez (sem retry) — se falhar, vai direto pro fallback
    // para economizar CPU time (limite ~150s na edge function)
    let aiResponse: Response | null = null;
    let lastStatus = 0;
    let lastErrorText = "";
    if (GEMINI_API_KEY) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
      try {
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
        if (resp.ok) {
          aiResponse = resp;
        } else {
          lastStatus = resp.status;
          lastErrorText = await resp.text();
          console.error(`Gemini direto -> ${resp.status}: ${lastErrorText.slice(0, 200)}`);
        }
      } catch (e) {
        console.error("Gemini direto exception:", e);
      }
    }

    // ============================================================
    // FALLBACK: Lovable AI Gateway (Gemini sem cota individual)
    // Acionado quando Google direto falhar (429 quota, 503, etc.)
    // ============================================================
    if (!aiResponse && LOVABLE_API_KEY) {
      console.log("[importar-curriculo] Fallback para Lovable AI Gateway");
      // Lovable AI usa formato OpenAI-compatível
      const lovableBody = JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemInstruction },
          {
            role: "user",
            content: [
              { type: "text", text: files.length > 1
                ? `Analise TODAS as ${files.length} páginas/imagens (mesmo currículo ou múltiplos) e chame a função extrair_curriculos.`
                : "Analise o documento e chame a função extrair_curriculos." },
              ...prepared.map((p) => ({
                type: "image_url",
                image_url: { url: `data:${p.file.type};base64,${p.base64}` },
              })),
            ],
          },
        ],
        tools: [{ type: "function", function: functionDeclaration }],
        tool_choice: { type: "function", function: { name: "extrair_curriculos" } },
        temperature: 0.1,
      });
      for (let attempt = 0; attempt < 2; attempt++) {
        const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
          },
          body: lovableBody,
        });
        if (resp.ok) {
          // Adapta resposta OpenAI → formato Gemini esperado abaixo
          const data = await resp.json();
          const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
          if (toolCall?.function?.arguments) {
            const args = typeof toolCall.function.arguments === "string"
              ? JSON.parse(toolCall.function.arguments)
              : toolCall.function.arguments;
            aiResponse = new Response(JSON.stringify({
              candidates: [{ content: { parts: [{ functionCall: { name: "extrair_curriculos", args } }] } }],
            }), { status: 200, headers: { "Content-Type": "application/json" } });
          } else {
            console.error("[importar-curriculo] Lovable AI sem tool_call:", JSON.stringify(data).slice(0, 800));
          }
          break;
        }
        lastStatus = resp.status;
        lastErrorText = await resp.text();
        console.error(`Lovable AI attempt ${attempt + 1} -> ${resp.status}: ${lastErrorText.slice(0, 200)}`);
        if (resp.status === 402) return jsonResponse({ error: "Créditos Lovable AI esgotados. Adicione créditos no workspace." }, 402);
        if (resp.status === 429) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        break;
      }
    }

    if (!aiResponse) {
      if (lastStatus === 503) return jsonResponse({ error: "Gemini está sobrecarregado no momento. Aguarde alguns segundos e tente novamente." }, 503);
      if (lastStatus === 429) return jsonResponse({ error: "Limite do Gemini atingido e fallback Lovable AI indisponível. Aguarde alguns minutos ou contate o admin para adicionar créditos." }, 429);
      if (lastStatus === 400 && lastErrorText.includes("API_KEY")) return jsonResponse({ error: "GEMINI_API_KEY inválida." }, 500);
      if (lastStatus === 403) return jsonResponse({ error: "GEMINI_API_KEY sem permissão ou inválida." }, 500);
      return jsonResponse({ error: "Erro ao processar currículo com Gemini" }, 500);
    }

    const aiData = await aiResponse.json();
    const candidateParts = aiData.candidates?.[0]?.content?.parts || [];
    const fnCall = candidateParts.find((p: any) => p.functionCall)?.functionCall;
    if (!fnCall?.args) {
      console.error("[importar-curriculo] sem functionCall:", JSON.stringify(aiData).slice(0, 1500));
      return jsonResponse({ error: "IA não conseguiu extrair dados do currículo" }, 422);
    }
    const parsed = fnCall.args;

    const candidatos = parsed.candidatos || [parsed];
    console.log("[importar-curriculo] candidatos extraídos:", candidatos.length, JSON.stringify(candidatos).slice(0, 1000));

    // Check duplicates for each candidate
    const results = [];
    for (const cand of candidatos) {
      let duplicata = null;
      if (cand.email) {
        const { data } = await supabase
          .from("candidatos")
          .select("id, nome_completo, email, telefone, user_id")
          .eq("email", cand.email)
          .maybeSingle();
        duplicata = data;
      }
      results.push({
        dados_extraidos: cand,
        duplicata,
      });
    }

    return jsonResponse({
      candidatos: results,
      total: results.length,
      arquivo_path: firstPath,
      paginas: files.length,
    });
  } catch (e) {
    console.error("importar-curriculo error:", e);
    return jsonResponse({
      error: e instanceof Error ? e.message : "Erro desconhecido",
    }, 500);
  }
});
