-- 1) Restrict direct access to sensitive representative CPF data.
DROP POLICY IF EXISTS "Secretaria read empresa_responsavel" ON public.empresa_responsavel;

CREATE OR REPLACE VIEW public.vw_empresa_responsavel_seguro
WITH (security_invoker = false)
AS
SELECT
  er.id,
  er.empresa_id,
  er.nome,
  er.cargo,
  er.email,
  er.telefone,
  CASE
    WHEN public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1
        FROM public.empresas e
        WHERE e.id = er.empresa_id
          AND e.user_id = auth.uid()
      )
      THEN er.cpf
    WHEN public.has_role(auth.uid(), 'secretaria'::public.app_role)
      THEN CASE
        WHEN er.cpf IS NULL OR length(regexp_replace(er.cpf, '\D', '', 'g')) < 2 THEN NULL
        ELSE '***.***.***-' || right(regexp_replace(er.cpf, '\D', '', 'g'), 2)
      END
    ELSE NULL
  END AS cpf,
  er.criado_em
FROM public.empresa_responsavel er
WHERE
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'secretaria'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.empresas e
    WHERE e.id = er.empresa_id
      AND e.user_id = auth.uid()
  );

REVOKE ALL ON public.vw_empresa_responsavel_seguro FROM anon;
GRANT SELECT ON public.vw_empresa_responsavel_seguro TO authenticated;

COMMENT ON VIEW public.vw_empresa_responsavel_seguro IS
  'Secure representative view: full CPF only for admins and owning companies; secretaria receives masked CPF.';

-- 2) Allow company users to read interviews for their own job postings.
DROP POLICY IF EXISTS "Empresa can view entrevistas for own vagas" ON public.entrevistas;

CREATE POLICY "Empresa can view entrevistas for own vagas"
ON public.entrevistas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.candidaturas c
    JOIN public.vagas v ON v.id = c.vaga_id
    JOIN public.empresas e ON e.id = v.empresa_id
    WHERE c.id = entrevistas.candidatura_id
      AND e.user_id = auth.uid()
  )
);