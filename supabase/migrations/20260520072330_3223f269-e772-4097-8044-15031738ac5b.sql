CREATE TABLE IF NOT EXISTS public.campanhas_comunicacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  canal text NOT NULL CHECK (canal IN ('whatsapp','email')),
  publico text NOT NULL CHECK (publico IN ('candidatos','empresas','leads')),
  filtros jsonb DEFAULT '{}'::jsonb,
  assunto text,
  mensagem text NOT NULL,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','pronta','enviada')),
  total_destinatarios integer DEFAULT 0,
  total_enviados integer DEFAULT 0,
  criado_por uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  enviada_em timestamptz
);

ALTER TABLE public.campanhas_comunicacao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria manage campanhas" ON public.campanhas_comunicacao
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin'));

CREATE TABLE IF NOT EXISTS public.campanha_destinatarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campanha_id uuid NOT NULL REFERENCES public.campanhas_comunicacao(id) ON DELETE CASCADE,
  nome text,
  contato text NOT NULL,
  ref_tipo text,
  ref_id uuid,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','enviado','erro')),
  enviado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.campanha_destinatarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria manage destinatarios" ON public.campanha_destinatarios
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin'));

CREATE INDEX IF NOT EXISTS idx_camp_dest_campanha ON public.campanha_destinatarios(campanha_id);
CREATE INDEX IF NOT EXISTS idx_campanhas_status ON public.campanhas_comunicacao(status);