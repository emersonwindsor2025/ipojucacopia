-- Drop existing write policies that use 'public' role
DROP POLICY IF EXISTS "Empresa owner delete empresa_responsavel" ON public.empresa_responsavel;
DROP POLICY IF EXISTS "Empresa owner insert empresa_responsavel" ON public.empresa_responsavel;
DROP POLICY IF EXISTS "Empresa owner update empresa_responsavel" ON public.empresa_responsavel;
DROP POLICY IF EXISTS "Admin manage empresa_responsavel" ON public.empresa_responsavel;

-- Re-create with 'authenticated' role
CREATE POLICY "Admin manage empresa_responsavel"
  ON public.empresa_responsavel
  FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Empresa owner insert empresa_responsavel"
  ON public.empresa_responsavel
  FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM empresas e
    WHERE e.id = empresa_responsavel.empresa_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Empresa owner update empresa_responsavel"
  ON public.empresa_responsavel
  FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM empresas e
    WHERE e.id = empresa_responsavel.empresa_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Empresa owner delete empresa_responsavel"
  ON public.empresa_responsavel
  FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM empresas e
    WHERE e.id = empresa_responsavel.empresa_id AND e.user_id = auth.uid()
  ));

-- Also fix the owner SELECT policy to use authenticated
DROP POLICY IF EXISTS "Empresa owner select empresa_responsavel" ON public.empresa_responsavel;
CREATE POLICY "Empresa owner select empresa_responsavel"
  ON public.empresa_responsavel
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM empresas e
    WHERE e.id = empresa_responsavel.empresa_id AND e.user_id = auth.uid()
  ));