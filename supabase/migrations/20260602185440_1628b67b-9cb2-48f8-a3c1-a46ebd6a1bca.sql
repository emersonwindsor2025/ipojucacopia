
CREATE TABLE public.empresa_interacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL,
  tipo text NOT NULL DEFAULT 'reuniao',
  assunto text NOT NULL,
  descricao text,
  data_interacao timestamptz NOT NULL DEFAULT now(),
  proxima_acao text,
  proxima_acao_data date,
  responsavel_user_id uuid,
  anexo_url text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_emp_int_empresa ON public.empresa_interacoes(empresa_id);
CREATE INDEX idx_emp_int_proxima ON public.empresa_interacoes(proxima_acao_data) WHERE proxima_acao_data IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresa_interacoes TO authenticated;
GRANT ALL ON public.empresa_interacoes TO service_role;

ALTER TABLE public.empresa_interacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage empresa_interacoes"
  ON public.empresa_interacoes FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Secretaria manage empresa_interacoes"
  ON public.empresa_interacoes FOR ALL
  USING (has_role(auth.uid(), 'secretaria'::app_role))
  WITH CHECK (has_role(auth.uid(), 'secretaria'::app_role));

CREATE POLICY "Empresa view own interacoes"
  ON public.empresa_interacoes FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.empresas e
    WHERE e.id = empresa_interacoes.empresa_id AND e.user_id = auth.uid()
  ));

CREATE OR REPLACE FUNCTION public.set_empresa_interacoes_updated()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_emp_int_updated
  BEFORE UPDATE ON public.empresa_interacoes
  FOR EACH ROW EXECUTE FUNCTION public.set_empresa_interacoes_updated();
