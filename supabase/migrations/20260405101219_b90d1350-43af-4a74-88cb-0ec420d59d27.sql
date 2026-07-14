
-- Add new columns to vagas
ALTER TABLE public.vagas ADD COLUMN IF NOT EXISTS quantidade_vagas INTEGER DEFAULT 1;
ALTER TABLE public.vagas ADD COLUMN IF NOT EXISTS mensagem_empresa TEXT;
ALTER TABLE public.vagas ADD COLUMN IF NOT EXISTS beneficios TEXT[];

-- Secretaria can insert vagas on behalf of companies
CREATE POLICY "Secretaria can manage vagas" ON public.vagas
  FOR ALL USING (public.has_role(auth.uid(), 'secretaria'));

-- Empresa can insert notifications (to notify secretaria)
CREATE POLICY "Empresa can insert notifications" ON public.notificacoes
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'empresa'));

-- Secretaria can insert notifications
CREATE POLICY "Secretaria can insert notifications" ON public.notificacoes
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'secretaria'));

-- Add resultado column to candidaturas for empresa feedback
ALTER TABLE public.candidaturas ADD COLUMN IF NOT EXISTS resultado TEXT;
ALTER TABLE public.candidaturas ADD COLUMN IF NOT EXISTS observacao_empresa TEXT;
ALTER TABLE public.candidaturas ADD COLUMN IF NOT EXISTS resultado_em TIMESTAMPTZ;

-- Empresa can update candidaturas for their vagas (to register results)
CREATE POLICY "Empresa can update own candidaturas" ON public.candidaturas
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM vagas v JOIN empresas e ON v.empresa_id = e.id
      WHERE v.id = candidaturas.vaga_id AND e.user_id = auth.uid()
    )
  );
