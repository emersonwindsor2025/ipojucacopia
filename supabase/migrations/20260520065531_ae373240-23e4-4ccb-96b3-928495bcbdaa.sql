
-- Estender programas
ALTER TABLE public.programas
  ADD COLUMN IF NOT EXISTS publico_alvo text,
  ADD COLUMN IF NOT EXISTS inscricoes_inicio date,
  ADD COLUMN IF NOT EXISTS inscricoes_fim date,
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS atualizado_em timestamptz NOT NULL DEFAULT now();

-- Leads investimento
CREATE TABLE IF NOT EXISTS public.leads_investimento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_nome text NOT NULL,
  cnpj text,
  setor text,
  contato_nome text,
  contato_email text,
  contato_telefone text,
  origem text,
  status text NOT NULL DEFAULT 'novo',
  potencial_empregos integer DEFAULT 0,
  investimento_estimado_faixa text,
  observacoes text,
  responsavel_id uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.leads_investimento ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin manage leads" ON public.leads_investimento;
DROP POLICY IF EXISTS "Secretaria manage leads" ON public.leads_investimento;
CREATE POLICY "Admin manage leads" ON public.leads_investimento FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage leads" ON public.leads_investimento FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));

-- Instituicoes de ensino
CREATE TABLE IF NOT EXISTS public.instituicoes_ensino (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'outro',
  contato_nome text,
  contato_email text,
  contato_telefone text,
  observacoes text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.instituicoes_ensino ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin manage instituicoes" ON public.instituicoes_ensino;
DROP POLICY IF EXISTS "Secretaria manage instituicoes" ON public.instituicoes_ensino;
DROP POLICY IF EXISTS "Authenticated read instituicoes" ON public.instituicoes_ensino;
CREATE POLICY "Admin manage instituicoes" ON public.instituicoes_ensino FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage instituicoes" ON public.instituicoes_ensino FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));
CREATE POLICY "Authenticated read instituicoes" ON public.instituicoes_ensino FOR SELECT TO authenticated USING (true);

-- Convenios
CREATE TABLE IF NOT EXISTS public.convenios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instituicao_id uuid NOT NULL REFERENCES public.instituicoes_ensino(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  data_inicio date,
  data_fim date,
  status text NOT NULL DEFAULT 'ativo',
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.convenios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin manage convenios" ON public.convenios;
DROP POLICY IF EXISTS "Secretaria manage convenios" ON public.convenios;
DROP POLICY IF EXISTS "Authenticated read convenios" ON public.convenios;
CREATE POLICY "Admin manage convenios" ON public.convenios FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage convenios" ON public.convenios FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));
CREATE POLICY "Authenticated read convenios" ON public.convenios FOR SELECT TO authenticated USING (true);

-- Turmas
CREATE TABLE IF NOT EXISTS public.turmas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  convenio_id uuid NOT NULL REFERENCES public.convenios(id) ON DELETE CASCADE,
  curso_id uuid REFERENCES public.cursos_catalogo(id),
  nome_turma text NOT NULL,
  data_inicio date,
  data_fim date,
  vagas integer DEFAULT 0,
  alunos_formados integer DEFAULT 0,
  status text NOT NULL DEFAULT 'planejada',
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.turmas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin manage turmas" ON public.turmas;
DROP POLICY IF EXISTS "Secretaria manage turmas" ON public.turmas;
DROP POLICY IF EXISTS "Authenticated read turmas" ON public.turmas;
CREATE POLICY "Admin manage turmas" ON public.turmas FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage turmas" ON public.turmas FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));
CREATE POLICY "Authenticated read turmas" ON public.turmas FOR SELECT TO authenticated USING (true);

-- Trigger atualizado_em
CREATE OR REPLACE FUNCTION public.touch_atualizado_em()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.atualizado_em = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_programas_touch ON public.programas;
CREATE TRIGGER trg_programas_touch BEFORE UPDATE ON public.programas
FOR EACH ROW EXECUTE FUNCTION public.touch_atualizado_em();

DROP TRIGGER IF EXISTS trg_leads_touch ON public.leads_investimento;
CREATE TRIGGER trg_leads_touch BEFORE UPDATE ON public.leads_investimento
FOR EACH ROW EXECUTE FUNCTION public.touch_atualizado_em();
