
CREATE TABLE IF NOT EXISTS public.acoes_mutirao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  descricao text,
  tipo text NOT NULL DEFAULT 'mutirao',
  local text,
  data_inicio date,
  data_fim date,
  status text NOT NULL DEFAULT 'ativo',
  criado_por uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.acoes_mutirao TO authenticated;
GRANT ALL ON public.acoes_mutirao TO service_role;

ALTER TABLE public.acoes_mutirao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage acoes_mutirao" ON public.acoes_mutirao
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage acoes_mutirao" ON public.acoes_mutirao
  FOR ALL TO authenticated USING (has_role(auth.uid(),'secretaria'::app_role)) WITH CHECK (has_role(auth.uid(),'secretaria'::app_role));
CREATE POLICY "Authenticated read acoes_mutirao" ON public.acoes_mutirao
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.tg_acoes_mutirao_updated()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.atualizado_em = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_acoes_mutirao_updated ON public.acoes_mutirao;
CREATE TRIGGER trg_acoes_mutirao_updated BEFORE UPDATE ON public.acoes_mutirao
  FOR EACH ROW EXECUTE FUNCTION public.tg_acoes_mutirao_updated();

ALTER TABLE public.candidatos
  ADD COLUMN IF NOT EXISTS origem_cadastro text,
  ADD COLUMN IF NOT EXISTS acao_mutirao_id uuid REFERENCES public.acoes_mutirao(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_candidatos_origem ON public.candidatos(origem_cadastro);
CREATE INDEX IF NOT EXISTS idx_candidatos_acao_mutirao ON public.candidatos(acao_mutirao_id);
