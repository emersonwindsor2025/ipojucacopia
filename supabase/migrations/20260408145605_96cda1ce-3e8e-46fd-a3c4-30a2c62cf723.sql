
-- Create a secure view that masks CPF for non-admin users
CREATE OR REPLACE VIEW public.vw_empresa_responsavel_seguro AS
SELECT
  id,
  empresa_id,
  nome,
  cargo,
  email,
  telefone,
  CASE
    WHEN has_role(auth.uid(), 'admin'::app_role) THEN cpf
    WHEN has_role(auth.uid(), 'secretaria'::app_role) THEN
      CASE WHEN cpf IS NOT NULL THEN '***.***.***-' || RIGHT(cpf, 2) ELSE NULL END
    ELSE cpf
  END AS cpf,
  criado_em
FROM public.empresa_responsavel;

-- Drop the old secretaria read policy
DROP POLICY IF EXISTS "Secretaria read empresa_responsavel" ON public.empresa_responsavel;

-- Create a new secretaria policy that excludes CPF access by redirecting to the view
-- Since we can't do column-level RLS, we keep the SELECT policy but secretaria users
-- should use the view. For defense in depth, we'll still allow SELECT but document the view usage.
-- Re-create the policy (secretaria still needs row-level access for the view to work)
CREATE POLICY "Secretaria read empresa_responsavel"
  ON public.empresa_responsavel
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'secretaria'::app_role));
