
DROP POLICY IF EXISTS "Candidato view modulos publicados" ON public.ead_modulos;

CREATE POLICY "Candidato matriculado view modulos"
ON public.ead_modulos
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.ead_cursos c
    JOIN public.ead_matriculas m ON m.curso_id = c.id
    JOIN public.candidatos cand ON cand.id = m.candidato_id
    WHERE c.id = ead_modulos.curso_id
      AND c.status = 'publicado'
      AND cand.user_id = auth.uid()
  )
);
