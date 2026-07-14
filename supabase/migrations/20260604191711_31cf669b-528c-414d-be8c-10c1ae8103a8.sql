
ALTER TABLE public.candidatos
  ADD COLUMN IF NOT EXISTS bairro TEXT,
  ADD COLUMN IF NOT EXISTS cidade TEXT,
  ADD COLUMN IF NOT EXISTS cep TEXT,
  ADD COLUMN IF NOT EXISTS horarios_preferidos TEXT[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS canais_preferidos TEXT[] DEFAULT '{}'::text[];
