CREATE OR REPLACE FUNCTION public.tg_set_atualizado_em()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.cbo_classificacao_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'executando' CHECK (status IN ('executando','pausado','concluido','erro')),
  lotes int NOT NULL DEFAULT 0,
  processados int NOT NULL DEFAULT 0,
  alta int NOT NULL DEFAULT 0,
  media int NOT NULL DEFAULT 0,
  baixa int NOT NULL DEFAULT 0,
  ultimo_erro text,
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz
);

CREATE UNIQUE INDEX cbo_jobs_unico_ativo
  ON public.cbo_classificacao_jobs (usuario_id)
  WHERE status IN ('executando','pausado');

GRANT SELECT, INSERT, UPDATE ON public.cbo_classificacao_jobs TO authenticated;
GRANT ALL ON public.cbo_classificacao_jobs TO service_role;

ALTER TABLE public.cbo_classificacao_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin/secretaria veem seus próprios jobs"
  ON public.cbo_classificacao_jobs FOR SELECT TO authenticated
  USING (
    auth.uid() = usuario_id
    AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'secretaria'))
  );

CREATE POLICY "Admin/secretaria criam seus próprios jobs"
  ON public.cbo_classificacao_jobs FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = usuario_id
    AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'secretaria'))
  );

CREATE POLICY "Admin/secretaria atualizam seus próprios jobs"
  ON public.cbo_classificacao_jobs FOR UPDATE TO authenticated
  USING (
    auth.uid() = usuario_id
    AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'secretaria'))
  )
  WITH CHECK (auth.uid() = usuario_id);

CREATE TRIGGER trg_cbo_jobs_updated
  BEFORE UPDATE ON public.cbo_classificacao_jobs
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_atualizado_em();