
CREATE POLICY "Secretaria can view empresa_responsavel"
ON public.empresa_responsavel
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'secretaria'::app_role));

CREATE POLICY "Authenticated can view open vagas"
ON public.vagas
FOR SELECT
TO authenticated
USING (status = 'aberta');
