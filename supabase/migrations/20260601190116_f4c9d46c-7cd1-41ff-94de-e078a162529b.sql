-- P1: Dossiê comportamental da vaga - colunas adicionais
ALTER TABLE public.vagas
  ADD COLUMN IF NOT EXISTS competencias jsonb,
  ADD COLUMN IF NOT EXISTS riscos jsonb,
  ADD COLUMN IF NOT EXISTS trilha_sugerida jsonb,
  ADD COLUMN IF NOT EXISTS pesos_match jsonb NOT NULL DEFAULT '{"tecnico":50,"comportamental":30,"territorial":20}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_vagas_cbo_codigo ON public.vagas(cbo_codigo);
CREATE INDEX IF NOT EXISTS idx_vagas_status ON public.vagas(status);
