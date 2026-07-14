
-- 1) Coluna de origem do CBO oficial em candidatos
ALTER TABLE public.candidatos
  ADD COLUMN IF NOT EXISTS origem_cbo text
    CHECK (origem_cbo IS NULL OR origem_cbo IN ('autodeclarado','manual','ia_confirmado','importado'));

-- 2) Tabela de sugestões de CBO geradas pela IA
CREATE TABLE IF NOT EXISTS public.candidato_cbo_sugestoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- FK real para candidatos.id (a tabela candidatos não possui coluna CPF hoje)
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  cbo_codigo text NOT NULL,
  cbo_titulo text NOT NULL,
  prioridade smallint NOT NULL CHECK (prioridade BETWEEN 1 AND 3),
  confianca text NOT NULL CHECK (confianca IN ('alta','media','baixa')),
  justificativa text,
  origem_campos text,
  status text NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente','confirmado','rejeitado')),
  confirmado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (candidato_id, prioridade)
);

CREATE INDEX IF NOT EXISTS idx_cbo_sug_candidato ON public.candidato_cbo_sugestoes(candidato_id);
CREATE INDEX IF NOT EXISTS idx_cbo_sug_status    ON public.candidato_cbo_sugestoes(status);
CREATE INDEX IF NOT EXISTS idx_cbo_sug_codigo    ON public.candidato_cbo_sugestoes(cbo_codigo);

-- 3) GRANTs (sem anon: tabela auth-only)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.candidato_cbo_sugestoes TO authenticated;
GRANT ALL ON public.candidato_cbo_sugestoes TO service_role;

-- 4) RLS
ALTER TABLE public.candidato_cbo_sugestoes ENABLE ROW LEVEL SECURITY;

-- Leitura: somente secretaria e admin
CREATE POLICY "Secretaria e Admin leem sugestoes CBO"
ON public.candidato_cbo_sugestoes
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'secretaria'::app_role)
);

-- Inserção: secretaria, admin (a IA roda via edge function com service_role, que bypassa RLS)
CREATE POLICY "Secretaria e Admin inserem sugestoes CBO"
ON public.candidato_cbo_sugestoes
FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'secretaria'::app_role)
);

-- Atualização (confirmar/rejeitar): secretaria e admin
CREATE POLICY "Secretaria e Admin atualizam sugestoes CBO"
ON public.candidato_cbo_sugestoes
FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'secretaria'::app_role)
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'secretaria'::app_role)
);

-- Exclusão: somente admin
CREATE POLICY "Admin exclui sugestoes CBO"
ON public.candidato_cbo_sugestoes
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 5) Trigger de consistência: se status mudar para confirmado/rejeitado,
--    registrar quem e quando (sem mexer em candidatos.cbo_*).
CREATE OR REPLACE FUNCTION public.tg_cbo_sug_marcar_confirmacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('confirmado','rejeitado') AND OLD.status = 'pendente' THEN
    NEW.confirmado_por := COALESCE(NEW.confirmado_por, auth.uid());
    NEW.confirmado_em  := COALESCE(NEW.confirmado_em, now());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cbo_sug_marcar_confirmacao ON public.candidato_cbo_sugestoes;
CREATE TRIGGER trg_cbo_sug_marcar_confirmacao
BEFORE UPDATE ON public.candidato_cbo_sugestoes
FOR EACH ROW EXECUTE FUNCTION public.tg_cbo_sug_marcar_confirmacao();

COMMENT ON TABLE public.candidato_cbo_sugestoes IS
  'Sugestões de CBO geradas pela IA. A IA só escreve aqui (status=pendente). O CBO oficial em candidatos só é alterado pela Secretaria via app, que também define candidatos.origem_cbo=''ia_confirmado''.';
