import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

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
  if (!sid || !token || !from) { console.log('[NPS MOCK]', to, body); return { ok: true, mock: true }; }
  const fromAddr = useWhatsapp && waFrom ? `whatsapp:${waFrom}` : from;
  const toAddr = useWhatsapp && waFrom ? `whatsapp:${to}` : to;
  const params = new URLSearchParams({ To: toAddr, From: fromAddr, Body: body });
  const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const data = await resp.json();
  if (!resp.ok) { console.error('Twilio error', data); return { ok: false }; }
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // Esta função é segura por ser idempotente (marca nps_enviado_em e não reenvia).
    // Se CRON_SECRET estiver configurado, exige o header para reforçar; caso contrário, permite.
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (cronSecret) {
      const provided = req.headers.get('x-cron-secret');
      if (provided !== cronSecret) return json({ error: 'Unauthorized' }, 401);
    }

    const url = Deno.env.get('SUPABASE_URL')!;
    const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const appUrl = Deno.env.get('APP_URL') || 'https://hubipojuca.lovable.app';

    // Elegíveis: pendente OU enviado (confirmação), sem NPS ainda enviado, finalizado há ≥24h
    const cutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: rows, error } = await svc.from('atendimentos')
      .select('id, nps_token, cidadao_nome, cidadao_telefone, canal, protocolo')
      .in('nps_status', ['pendente', 'enviado'])
      .is('nps_enviado_em', null)
      .is('nps_nota', null)
      .lte('created_at', cutoff)
      .limit(50);
    if (error) throw error;

    let sent = 0, skipped = 0;
    for (const r of rows || []) {
      const to = normalizeBR(r.cidadao_telefone || '');
      if (!to) {
        await svc.from('atendimentos').update({ nps_status: 'dispensado' }).eq('id', r.id);
        skipped++;
        continue;
      }
      const nome = (r.cidadao_nome || '').split(' ')[0] || '';
      const link = `${appUrl}/nps/${r.nps_token}`;
      const msg = `Olá ${nome}! Como você avalia o atendimento da Secretaria de Ipojuca (protocolo ${r.protocolo})? Responda de 0 a 10 em: ${link}`;
      const ok = await sendTwilio(to, msg, r.canal === 'whatsapp');
      if ((ok as any).ok) {
        await svc.from('atendimentos').update({ nps_enviado_em: new Date().toISOString() }).eq('id', r.id);
        sent++;
      }
    }
    return json({ ok: true, sent, skipped, scanned: rows?.length || 0 });
  } catch (e) {
    console.error('disparar-nps-atendimentos', e);
    return json({ error: String(e) }, 500);
  }
});