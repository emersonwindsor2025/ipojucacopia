ALTER TABLE public.candidatos
  ADD COLUMN IF NOT EXISTS cbo_codigo text,
  ADD COLUMN IF NOT EXISTS cbo_titulo text;

CREATE INDEX IF NOT EXISTS idx_candidatos_cbo_codigo ON public.candidatos(cbo_codigo);