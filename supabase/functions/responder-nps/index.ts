import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { z } from 'npm:zod@3.23.8';
import { rateLimit, clientKey } from '../_shared/rateLimit.ts';

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const rl = rateLimit(`nps:${clientKey(req)}`, 10, 60_000);
    if (!rl.ok) return json({ error: 'Too many requests' }, 429);

    const url = Deno.env.get('SUPABASE_URL')!;
    const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    if (req.method === 'GET') {
      const u = new URL(req.url);
      const token = u.searchParams.get('token');
      if (!token) return json({ error: 'token obrigatório' }, 400);
      const { data } = await svc.from('atendimentos')
        .select('protocolo, cidadao_nome, encaminhamento, nps_nota, nps_status')
        .eq('nps_token', token).maybeSingle();
      if (!data) return json({ error: 'Atendimento não encontrado' }, 404);
      return json({
        protocolo: data.protocolo,
        nome: data.cidadao_nome,
        encaminhamento: data.encaminhamento,
        ja_respondido: data.nps_nota !== null,
        nota: data.nps_nota,
      });
    }

    const parsed = z.object({
      token: z.string().uuid(),
      nota: z.number().int().min(0).max(10),
    }).safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Payload inválido' }, 400);

    const { data: at } = await svc.from('atendimentos')
      .select('id, nps_nota')
      .eq('nps_token', parsed.data.token).maybeSingle();
    if (!at) return json({ error: 'Atendimento não encontrado' }, 404);
    if (at.nps_nota !== null) return json({ ok: true, ja_respondido: true });

    const { error: upErr } = await svc.from('atendimentos')
      .update({ nps_nota: parsed.data.nota, nps_status: 'respondido' })
      .eq('id', at.id);
    if (upErr) throw upErr;

    return json({ ok: true });
  } catch (e) {
    console.error('responder-nps', e);
    return json({ error: String(e) }, 500);
  }
});