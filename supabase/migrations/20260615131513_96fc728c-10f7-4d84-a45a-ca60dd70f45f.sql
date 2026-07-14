
ALTER VIEW public.vw_ead_quiz_opcoes_candidato SET (security_invoker = true);

CREATE POLICY "Candidato matriculado vê opcoes"
ON public.ead_quiz_opcoes
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.ead_quiz_questoes q
    JOIN public.ead_aulas a       ON a.id = q.aula_id
    JOIN public.ead_modulos m     ON m.id = a.modulo_id
    JOIN public.ead_cursos c      ON c.id = m.curso_id
    JOIN public.ead_matriculas mt ON mt.curso_id = c.id
    JOIN public.candidatos cand   ON cand.id = mt.candidato_id
    WHERE q.id = ead_quiz_opcoes.questao_id
      AND c.status = 'publicado'
      AND cand.user_id = auth.uid()
  )
);
