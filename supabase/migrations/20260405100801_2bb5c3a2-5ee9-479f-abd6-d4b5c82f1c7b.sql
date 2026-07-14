
-- Entrevistas table
CREATE TABLE public.entrevistas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidatura_id UUID REFERENCES public.candidaturas(id) ON DELETE CASCADE NOT NULL,
  data_hora TIMESTAMPTZ NOT NULL,
  local TEXT,
  observacoes TEXT,
  status TEXT DEFAULT 'agendada',
  criado_em TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.entrevistas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria can manage entrevistas" ON public.entrevistas
  FOR ALL USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage entrevistas" ON public.entrevistas
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Candidato can view own entrevistas" ON public.entrevistas
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.candidaturas c
      JOIN public.candidatos ca ON c.candidato_id = ca.id
      WHERE c.id = entrevistas.candidatura_id AND ca.user_id = auth.uid()
    )
  );
