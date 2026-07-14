
-- 1. Fix empresas: restrict SELECT to authenticated users only
DROP POLICY IF EXISTS "Public can view empresas" ON public.empresas;
CREATE POLICY "Authenticated can view empresas"
ON public.empresas
FOR SELECT
TO authenticated
USING (true);

-- 2. Fix user_roles: block non-admin write access
CREATE POLICY "Block non-admin write on user_roles"
ON public.user_roles
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
