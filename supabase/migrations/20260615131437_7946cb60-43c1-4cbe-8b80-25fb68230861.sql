
-- 1) ATENDIMENTOS: restringir INSERT a papéis específicos
DROP POLICY IF EXISTS "Atendente insere próprios atendimentos" ON public.atendimentos;
CREATE POLICY "Atendente insere próprios atendimentos"
ON public.atendimentos
FOR INSERT
TO authenticated
WITH CHECK (
  atendente_id = auth.uid()
  AND (
    public.has_role(auth.uid(), 'atendente'::public.app_role)
    OR public.has_role(auth.uid(), 'secretaria'::public.app_role)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);

-- Esconde nps_token de leituras feitas pela API (Data API roda como anon/authenticated).
REVOKE SELECT (nps_token) ON public.atendimentos FROM authenticated;
REVOKE SELECT (nps_token) ON public.atendimentos FROM anon;

-- 2) EAD_QUIZ_OPCOES: view segura para candidatos (sem coluna `correta`)
CREATE OR REPLACE VIEW public.vw_ead_quiz_opcoes_candidato AS
SELECT o.id, o.questao_id, o.texto, o.ordem
FROM public.ead_quiz_opcoes o
WHERE EXISTS (
  SELECT 1
  FROM public.ead_quiz_questoes q
  JOIN public.ead_aulas a       ON a.id = q.aula_id
  JOIN public.ead_modulos m     ON m.id = a.modulo_id
  JOIN public.ead_cursos c      ON c.id = m.curso_id
  JOIN public.ead_matriculas mt ON mt.curso_id = c.id
  JOIN public.candidatos cand   ON cand.id = mt.candidato_id
  WHERE q.id = o.questao_id
    AND c.status = 'publicado'
    AND cand.user_id = auth.uid()
);

GRANT SELECT ON public.vw_ead_quiz_opcoes_candidato TO authenticated;
