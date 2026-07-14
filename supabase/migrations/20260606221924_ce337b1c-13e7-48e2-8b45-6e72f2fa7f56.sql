
-- 1. Remove direct candidate SELECT on ead_quiz_opcoes (must go via vw_ead_quiz_opcoes_aluno)
DROP POLICY IF EXISTS "Candidato view opcoes matriculado" ON public.ead_quiz_opcoes;

-- 2. Restrict vagas public read to authenticated users only (anon should not read AI fields)
DROP POLICY IF EXISTS "Public can view open vagas" ON public.vagas;
CREATE POLICY "Authenticated can view open vagas"
ON public.vagas
FOR SELECT
TO authenticated
USING (status = 'aberta');

REVOKE SELECT ON public.vagas FROM anon;
