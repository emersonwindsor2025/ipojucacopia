-- Drop the overly broad authenticated SELECT policy
DROP POLICY IF EXISTS "Authenticated can view empresas" ON public.empresas;

-- Owner can view their own empresa
CREATE POLICY "Empresa owner can view own"
ON public.empresas
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Secretaria can view all empresas
CREATE POLICY "Secretaria can view all empresas"
ON public.empresas
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'secretaria'::app_role));