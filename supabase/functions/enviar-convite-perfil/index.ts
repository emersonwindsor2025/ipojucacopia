import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { z } from 'npm:zod@3.23.8';

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

function normalizeBR(tel: string): string | null {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  return d.startsWith('55') ? `+${d}` : `+55${d}`;
}

async function sendWhatsapp(to: string, body: string) {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  const waFrom = Deno.env.get('TWILIO_WHATSAPP_FROM');
  if (!sid || !token || !waFrom) {
    console.log('[CONVITE PERFIL MOCK]', to, body);
    return { ok: true, mock: true };
  }
  const params = new URLSearchParams({
    To: `whatsapp:${to}`,
    From: `whatsapp:${waFrom}`,
    Body: body,
  });
  const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params,
  });
  const data = await resp.json();
  if (!resp.ok) {
    console.error('Twilio error', data);
    return { ok: false, error: data?.message || JSON.stringify(data) };
  }
  return { ok: true, sid: data.sid };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Auth: somente Secretaria/Admin
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!);
    const { data: { user } } = await anon.auth.getUser(auth.replace('Bearer ', ''));
    if (!user) return json({ error: 'Unauthorized' }, 401);
    const { data: roles } = await svc.from('user_roles').select('role').eq('user_id', user.id);
    const ok = (roles || []).some((r: any) => r.role === 'admin' || r.role === 'secretaria');
    if (!ok) return json({ error: 'Forbidden' }, 403);

    const parsed = z.object({ convite_id: z.string().uuid() })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Payload inválido' }, 400);

    const { data: convite, error } = await svc
      .from('convites_perfil')
      .select('id, status, candidato_id, vaga_id')
      .eq('id', parsed.data.convite_id)
      .maybeSingle();
    if (error || !convite) return json({ error: 'Convite não encontrado' }, 404);

    // SALVAGUARDA: só envia se status = 'confirmado'
    if (convite.status !== 'confirmado') {
      return json({
        error: 'Convite não confirmado. Apenas convites com status "confirmado" podem ser enviados.',
        status_atual: convite.status,
      }, 409);
    }

    const [{ data: cand }, { data: vaga }] = await Promise.all([
      svc.from('candidatos').select('nome_completo, telefone').eq('id', convite.candidato_id).maybeSingle(),
      svc.from('vagas').select('titulo, empresa_id').eq('id', convite.vaga_id).maybeSingle(),
    ]);
    if (!cand || !vaga) return json({ error: 'Candidato ou vaga não encontrados' }, 404);

    const to = normalizeBR(cand.telefone || '');
    if (!to) {
      await svc.from('convites_perfil').update({
        erro_envio: 'sem telefone válido',
      }).eq('id', convite.id);
      return json({ error: 'Candidato sem telefone válido' }, 400);
    }

    const primeiroNome = (cand.nome_completo || '').split(' ')[0] || '';
    const link = `${Deno.env.get('APP_PUBLIC_URL') || 'https://hubipojuca.lovable.app'}/avaliacao-comportamental`;
    const msg = `Olá, ${primeiroNome}! Aqui é da Secretaria de Desenvolvimento Econômico de Ipojuca. Você tem chance em uma vaga de ${vaga.titulo}. Para avançar, complete seu perfil rápido (uns 10 min): ${link}. Qualquer dúvida, é só responder aqui.`;

    const r = await sendWhatsapp(to, msg);
    if (!r.ok) {
      await svc.from('convites_perfil').update({
        erro_envio: String((r as any).error || 'falha no envio'),
      }).eq('id', convite.id);
      return json({ ok: false, error: (r as any).error }, 502);
    }

    await svc.from('convites_perfil').update({
      status: 'enviado',
      enviado_em: new Date().toISOString(),
      mensagem_preview: msg,
      erro_envio: null,
    }).eq('id', convite.id);

    return json({ ok: true, mock: (r as any).mock || false, sid: (r as any).sid || null });
  } catch (e) {
    console.error('enviar-convite-perfil', e);
    return json({ error: String(e) }, 500);
  }
});