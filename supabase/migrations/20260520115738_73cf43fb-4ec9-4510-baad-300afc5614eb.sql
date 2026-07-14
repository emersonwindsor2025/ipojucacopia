
-- Tabela de mensagens do coach
CREATE TABLE public.coach_mensagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL,
  tipo text NOT NULL DEFAULT 'matinal', -- matinal | alerta_inatividade | alerta_marco | alerta_vaga | conquista
  titulo text NOT NULL,
  mensagem text NOT NULL,
  contexto jsonb NOT NULL DEFAULT '{}'::jsonb,
  lida boolean NOT NULL DEFAULT false,
  criada_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_coach_msg_candidato ON public.coach_mensagens(candidato_id, criada_em DESC);
ALTER TABLE public.coach_mensagens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato view own coach msg" ON public.coach_mensagens FOR SELECT
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = coach_mensagens.candidato_id AND c.user_id = auth.uid()));

CREATE POLICY "Candidato update own coach msg" ON public.coach_mensagens FOR UPDATE
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = coach_mensagens.candidato_id AND c.user_id = auth.uid()));

CREATE POLICY "Secretaria view coach msg" ON public.coach_mensagens FOR SELECT
USING (has_role(auth.uid(), 'secretaria'::app_role));

CREATE POLICY "Admin manage coach msg" ON public.coach_mensagens FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Preferências do coach por candidato
CREATE TABLE public.coach_preferencias (
  candidato_id uuid PRIMARY KEY,
  ativo boolean NOT NULL DEFAULT true,
  tom_preferido text NOT NULL DEFAULT 'adaptativo', -- adaptativo | empatico | direto
  horario_matinal time NOT NULL DEFAULT '07:00',
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.coach_preferencias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato manage own prefs" ON public.coach_preferencias FOR ALL
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = coach_preferencias.candidato_id AND c.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = coach_preferencias.candidato_id AND c.user_id = auth.uid()));

CREATE POLICY "Secretaria view prefs" ON public.coach_preferencias FOR SELECT
USING (has_role(auth.uid(), 'secretaria'::app_role));

CREATE POLICY "Admin manage prefs" ON public.coach_preferencias FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Extensões para cron
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Agendamento: mensagem matinal 07h (Recife = UTC-3 → 10h UTC)
SELECT cron.schedule(
  'coach-ia-diario-7h',
  '0 10 * * *',
  $$
  SELECT net.http_post(
    url := 'https://qjlrkjslcppmqigpnzoc.supabase.co/functions/v1/coach-ia-diario',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqbHJranNsY3BwbXFpZ3Buem9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNzAwODksImV4cCI6MjA5MDk0NjA4OX0.Eszx2DXOHjbsjRYTirFv9w3Dr0lo2uQnijpmKbAdi0U"}'::jsonb,
    body := jsonb_build_object('trigger','cron','run_at', now())
  );
  $$
);

-- Agendamento: alertas inteligentes a cada 6h
SELECT cron.schedule(
  'coach-ia-alertas-6h',
  '15 */6 * * *',
  $$
  SELECT net.http_post(
    url := 'https://qjlrkjslcppmqigpnzoc.supabase.co/functions/v1/coach-ia-alertas',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqbHJranNsY3BwbXFpZ3Buem9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNzAwODksImV4cCI6MjA5MDk0NjA4OX0.Eszx2DXOHjbsjRYTirFv9w3Dr0lo2uQnijpmKbAdi0U"}'::jsonb,
    body := jsonb_build_object('trigger','cron','run_at', now())
  );
  $$
);
