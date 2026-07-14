ALTER TABLE public.atendimentos
  ADD COLUMN IF NOT EXISTS cidadao_telefone text,
  ADD COLUMN IF NOT EXISTS nps_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  ADD COLUMN IF NOT EXISTS nps_enviado_em timestamptz;

CREATE INDEX IF NOT EXISTS idx_atendimentos_nps_pendente
  ON public.atendimentos (nps_status, nps_enviado_em, created_at)
  WHERE nps_nota IS NULL;