-- Índices para acelerar listagens de candidatos (páginas em branco por queries lentas)
CREATE INDEX IF NOT EXISTS idx_candidatos_status_criado_em
  ON public.candidatos (status, criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_candidatos_status_geo_status_criado_em
  ON public.candidatos (status, geo_status, criado_em ASC);

CREATE INDEX IF NOT EXISTS idx_candidatos_cbo_codigo_status
  ON public.candidatos (cbo_codigo, status);

CREATE INDEX IF NOT EXISTS idx_candidatos_criado_em
  ON public.candidatos (criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_candidato_cbo_sugestoes_candidato_id
  ON public.candidato_cbo_sugestoes (candidato_id);

CREATE INDEX IF NOT EXISTS idx_candidaturas_candidato_id
  ON public.candidaturas (candidato_id);

CREATE INDEX IF NOT EXISTS idx_candidaturas_vaga_id
  ON public.candidaturas (vaga_id);

CREATE INDEX IF NOT EXISTS idx_candidaturas_etapa_criado_em
  ON public.candidaturas (etapa, criado_em DESC);

ANALYZE public.candidatos;
ANALYZE public.candidato_cbo_sugestoes;
ANALYZE public.candidaturas;