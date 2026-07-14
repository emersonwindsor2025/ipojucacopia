-- Módulo de Atendimentos
CREATE TABLE public.atendimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text UNIQUE NOT NULL,
  atendente_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  cidadao_id uuid REFERENCES public.candidatos(id) ON DELETE SET NULL,
  cidadao_cpf text NOT NULL,
  cidadao_nome text NOT NULL,
  novo_cidadao boolean NOT NULL DEFAULT false,
  canal text NOT NULL CHECK (canal IN ('presencial','whatsapp')),
  relato text NOT NULL,
  resumo_ia text,
  motivo text NOT NULL CHECK (motivo IN (
    'Busca por emprego','Orientação profissional','Atualização cadastral',
    'Qualificação / cursos','Informação sobre vagas','Apoio a empreendedor','Outros'
  )),
  encaminhamento text NOT NULL CHECK (encaminhamento IN (
    'Indicação a vaga','Inscrição em qualificação','Atualização de cadastro',
    'Encaminhamento ao SINE','Orientação realizada','Agendamento de retorno'
  )),
  confianca_ia text CHECK (confianca_ia IN ('alta','media','baixa')),
  observacoes text,
  iniciado_em timestamptz NOT NULL,
  finalizado_em timestamptz,
  duracao_segundos integer,
  nps_status text NOT NULL DEFAULT 'pendente' CHECK (nps_status IN ('pendente','enviado','respondido','dispensado')),
  nps_nota integer CHECK (nps_nota IS NULL OR (nps_nota BETWEEN 0 AND 10)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.atendimentos TO authenticated;
GRANT ALL ON public.atendimentos TO service_role;

ALTER TABLE public.atendimentos ENABLE ROW LEVEL SECURITY;

-- Atendente (papel 'secretaria' atua como atendente também; aqui criamos policy genérica:
-- qualquer usuário autenticado pode inserir como ele mesmo e ler seus próprios atendimentos)
CREATE POLICY "Atendente insere próprios atendimentos"
ON public.atendimentos FOR INSERT TO authenticated
WITH CHECK (atendente_id = auth.uid());

CREATE POLICY "Atendente lê próprios atendimentos"
ON public.atendimentos FOR SELECT TO authenticated
USING (atendente_id = auth.uid());

-- Secretaria: leitura e atualização total
CREATE POLICY "Secretaria lê todos atendimentos"
ON public.atendimentos FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Secretaria atualiza atendimentos"
ON public.atendimentos FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'secretaria'))
WITH CHECK (public.has_role(auth.uid(), 'secretaria'));

-- Admin: leitura total
CREATE POLICY "Admin lê todos atendimentos"
ON public.atendimentos FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Índices
CREATE INDEX idx_atendimentos_cidadao_cpf ON public.atendimentos (cidadao_cpf);
CREATE INDEX idx_atendimentos_atendente_id ON public.atendimentos (atendente_id);
CREATE INDEX idx_atendimentos_created_at_desc ON public.atendimentos (created_at DESC);

-- Trigger updated_at
CREATE OR REPLACE FUNCTION public.tg_atendimentos_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_atendimentos_updated_at
BEFORE UPDATE ON public.atendimentos
FOR EACH ROW EXECUTE FUNCTION public.tg_atendimentos_set_updated_at();

-- View histórico (security_invoker para respeitar RLS do consultante)
CREATE OR REPLACE VIEW public.vw_historico_atendimentos
WITH (security_invoker = true) AS
SELECT
  a.id,
  a.protocolo,
  a.created_at AS data,
  a.cidadao_cpf,
  a.cidadao_nome,
  a.canal,
  a.motivo,
  a.encaminhamento,
  a.resumo_ia,
  a.atendente_id,
  COALESCE(u.raw_user_meta_data->>'nome',
           u.raw_user_meta_data->>'full_name',
           u.email) AS atendente_nome,
  a.duracao_segundos,
  a.nps_nota
FROM public.atendimentos a
LEFT JOIN auth.users u ON u.id = a.atendente_id
ORDER BY a.created_at DESC;

GRANT SELECT ON public.vw_historico_atendimentos TO authenticated;
GRANT SELECT ON public.vw_historico_atendimentos TO service_role;