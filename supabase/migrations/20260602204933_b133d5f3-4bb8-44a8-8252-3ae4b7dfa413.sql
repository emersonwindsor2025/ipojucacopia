CREATE POLICY "Empresa owner can view own vagas"
ON public.vagas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.empresas e
    WHERE e.id = vagas.empresa_id AND e.user_id = auth.uid()
  )
);