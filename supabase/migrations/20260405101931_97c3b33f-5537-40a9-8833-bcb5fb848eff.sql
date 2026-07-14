
-- New columns (others already exist)
ALTER TABLE public.candidatos ADD COLUMN IF NOT EXISTS curso_desejado TEXT;
ALTER TABLE public.candidatos ADD COLUMN IF NOT EXISTS experiencia_profissional TEXT;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_cand_status ON public.candidatos(status);
CREATE INDEX IF NOT EXISTS idx_cand_situacao ON public.candidatos(situacao_atual);
CREATE INDEX IF NOT EXISTS idx_cand_escolar ON public.candidatos(escolaridade);
CREATE INDEX IF NOT EXISTS idx_cand_canal ON public.candidatos(canal_preferido);
CREATE INDEX IF NOT EXISTS idx_cand_area ON public.candidatos(area_atuacao_desejada);
CREATE INDEX IF NOT EXISTS idx_cand_empreender ON public.candidatos(quer_empreender);
