
ALTER TABLE public.cadastros_mutirao
  ADD COLUMN IF NOT EXISTS dados_extraidos jsonb,
  ADD COLUMN IF NOT EXISTS extracao_status text DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS extracao_erro text,
  ADD COLUMN IF NOT EXISTS candidato_id uuid,
  ADD COLUMN IF NOT EXISTS verificado_em timestamptz,
  ADD COLUMN IF NOT EXISTS verificado_por uuid;
