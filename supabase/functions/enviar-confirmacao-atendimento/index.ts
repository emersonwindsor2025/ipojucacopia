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

async function sendTwilio(to: string, body: string, useWhatsapp: boolean) {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  const from = Deno.env.get('TWILIO_FROM_NUMBER');
  const waFrom = Deno.env.get('TWILIO_WHATSAPP_FROM');
  if (!sid || !token || !from) {
    console.log('[MSG MOCK]', to, body);
    return { ok: true, mock: true };
  }
  const fromAddr = useWhatsapp && waFrom ? `whatsapp:${waFrom}` : from;
  const toAddr = useWhatsapp && waFrom ? `whatsapp:${to}` : to;
  const params = new URLSearchParams({ To: toAddr, From: fromAddr, Body: body });
  const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const data = await resp.json();
  if (!resp.ok) { console.error('Twilio error', data); return { ok: false, error: data }; }
  return { ok: true, sid: data.sid };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const cronSecret = Deno.env.get('CRON_SECRET');
    const isCron = !!cronSecret && req.headers.get('x-cron-secret') === cronSecret;

    const url = Deno.env.get('SUPABASE_URL')!;
    const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    if (!isCron) {
      const auth = req.headers.get('Authorization');
      if (!auth?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
      const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!);
      const { data: { user } } = await anon.auth.getUser(auth.replace('Bearer ', ''));
      if (!user) return json({ error: 'Unauthorized' }, 401);
      const { data: roles } = await svc.from('user_roles').select('role').eq('user_id', user.id);
      const ok = (roles || []).some((r: any) => r.role === 'admin' || r.role === 'secretaria');
      if (!ok) return json({ error: 'Forbidden' }, 403);
    }

    const parsed = z.object({ atendimento_id: z.string().uuid() })
      .safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Payload inválido' }, 400);

    const { data: at, error } = await svc.from('atendimentos')
      .select('id, protocolo, cidadao_nome, cidadao_telefone, canal, encaminhamento, nps_status')
      .eq('id', parsed.data.atendimento_id).maybeSingle();
    if (error || !at) return json({ error: 'Atendimento não encontrado' }, 404);

    const to = normalizeBR(at.cidadao_telefone || '');
    if (!to) {
      // Sem telefone — apenas marca como dispensado para não entrar no NPS
      await svc.from('atendimentos').update({ nps_status: 'dispensado' }).eq('id', at.id);
      return json({ ok: true, skipped: 'sem telefone' });
    }

    const nome = (at.cidadao_nome || '').split(' ')[0] || '';
    const msg = `Olá ${nome}! Seu atendimento na Secretaria de Ipojuca foi registrado. Protocolo: ${at.protocolo}. Encaminhamento: ${at.encaminhamento}. Em breve você receberá uma breve pesquisa de satisfação.`;
    const useWa = at.canal === 'whatsapp';

    const r = await sendTwilio(to, msg, useWa);
    await svc.from('atendimentos').update({ nps_status: 'enviado' }).eq('id', at.id);

    return json({ ok: true, mock: (r as any).mock || false, sid: (r as any).sid || null });
  } catch (e) {
    console.error('enviar-confirmacao-atendimento', e);
    return json({ error: String(e) }, 500);
  }
});