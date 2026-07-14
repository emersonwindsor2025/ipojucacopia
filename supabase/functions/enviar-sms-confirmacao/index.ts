import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { rateLimit, clientKey } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // Rate limit: 5 SMS por IP por minuto (anti-abuso / controle de custo)
    const rl = rateLimit(`sms:${clientKey(req)}`, 5, 60_000);
    if (!rl.ok) {
      return new Response(JSON.stringify({ error: 'Too many requests', retryAfter: rl.retryAfter }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter ?? 60) },
      });
    }

    // Auth: aceita JWT de admin/secretaria OU header x-cron-secret correspondendo a CRON_SECRET
    const cronSecret = Deno.env.get('CRON_SECRET');
    const providedCron = req.headers.get('x-cron-secret');
    const isCron = !!cronSecret && providedCron === cronSecret;

    if (!isCron) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.1');
      const url = Deno.env.get('SUPABASE_URL')!;
      const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!);
      const svc = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      const { data: { user } } = await anon.auth.getUser(authHeader.replace('Bearer ', ''));
      if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: roles } = await svc.from('user_roles').select('role').eq('user_id', user.id);
      const ok = (roles || []).some((r: any) => r.role === 'admin' || r.role === 'secretaria');
      if (!ok) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const parsed = z.object({
      telefone: z.string().regex(/^\+?[0-9\s()-]{10,20}$/),
      nome: z.string().trim().max(120).optional(),
      protocolo: z.string().regex(/^[A-Z0-9]{4,20}$/i),
    }).safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Payload inválido', details: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { telefone, nome, protocolo } = parsed.data;

    const mensagem = `Olá ${nome || ''}! Seus documentos foram recebidos no Mutirão de Emprego Suape. Protocolo: ${protocolo}. A Secretaria de Ipojuca irá verificar e retornar em até 3 dias úteis. Dúvidas: (81) 3559-XXXX`;

    const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const token = Deno.env.get('TWILIO_AUTH_TOKEN');
    const from = Deno.env.get('TWILIO_FROM_NUMBER');

    if (!sid || !token || !from) {
      console.log('[SMS MOCK]', telefone, mensagem);
      return new Response(JSON.stringify({ ok: true, mock: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Normaliza telefone para E.164 (+55...)
    const digits = String(telefone).replace(/\D/g, '');
    const to = digits.startsWith('55') ? `+${digits}` : `+55${digits}`;

    const body = new URLSearchParams({ To: to, From: from, Body: mensagem });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    const data = await resp.json();
    if (!resp.ok) {
      console.error('Twilio error', data);
      return new Response(JSON.stringify({ error: data }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: true, sid: data.sid }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});