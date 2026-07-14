-- 1. Fix SECURITY DEFINER view: vw_vagas_publicas deve usar security_invoker
ALTER VIEW public.vw_vagas_publicas SET (security_invoker = true);

-- 2. Restringir SELECT em vagas: empresa só vê suas vagas quando conta_ativa=true
DROP POLICY IF EXISTS "Empresa owner can view own vagas" ON public.vagas;
CREATE POLICY "Empresa owner can view own vagas"
ON public.vagas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.empresas e
    WHERE e.id = vagas.empresa_id
      AND e.user_id = auth.uid()
      AND COALESCE(e.conta_ativa, false) = true
  )
);