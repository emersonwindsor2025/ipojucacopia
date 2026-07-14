
ALTER TABLE public.cadastros_mutirao
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS geo_accuracy double precision,
  ADD COLUMN IF NOT EXISTS geo_source text;
