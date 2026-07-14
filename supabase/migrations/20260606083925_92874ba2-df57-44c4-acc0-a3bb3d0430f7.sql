
-- Revert previous SECURITY DEFINER views to security_invoker and use column-level grants instead

-- ===== EAD QUIZ =====
-- Restore candidate SELECT policy (so view with security_invoker works)
CREATE POLICY "Candidato view opcoes matriculado"
ON public.ead_quiz_opcoes
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1
  FROM public.ead_quiz_questoes q
  JOIN public.ead_aulas a ON a.id = q.aula_id
  JOIN public.ead_modulos m ON m.id = a.modulo_id
  JOIN public.ead_cursos c ON c.id = m.curso_id
  JOIN public.ead_matriculas mt ON mt.curso_id = c.id
  JOIN public.candidatos cand ON cand.id = mt.candidato_id
  WHERE q.id = ead_quiz_opcoes.questao_id
    AND c.status = 'publicado'
    AND cand.user_id = auth.uid()
));

-- Recreate the safe view with security_invoker=true
DROP VIEW IF EXISTS public.vw_ead_quiz_opcoes_aluno;
CREATE VIEW public.vw_ead_quiz_opcoes_aluno
WITH (security_invoker = true)
AS
SELECT id, questao_id, texto, ordem
FROM public.ead_quiz_opcoes;

GRANT SELECT ON public.vw_ead_quiz_opcoes_aluno TO authenticated;

-- Column-level privileges: prevent authenticated (candidate) from selecting the "correta" column
REVOKE SELECT ON public.ead_quiz_opcoes FROM authenticated;
GRANT SELECT (id, questao_id, texto, ordem) ON public.ead_quiz_opcoes TO authenticated;
-- Keep full grants for service_role; admin/secretaria use service_role or definer functions
GRANT ALL ON public.ead_quiz_opcoes TO service_role;

-- ===== VAGAS =====
-- Restore public select policy (anon job-board listing)
CREATE POLICY "Public can view open vagas"
ON public.vagas
FOR SELECT
USING (status = 'aberta');

-- Drop the public-facing view (not needed with column privileges)
DROP VIEW IF EXISTS public.vw_vagas_publicas;

-- Column-level privileges: restrict anon to only safe public columns
REVOKE SELECT ON public.vagas FROM anon;
GRANT SELECT (
  id, empresa_id, titulo, descricao, area, nivel, modalidade,
  salario_faixa, beneficios, quantidade_vagas, mensagem_empresa,
  bairro, endereco_trabalho, latitude, longitude,
  cbo_codigo, cbo_titulo, cbo_sugerido, criado_em, status,
  perfil_tecnico, perfil_comportamental
) ON public.vagas TO anon;
-- authenticated keeps full access (RLS still applies)
GRANT SELECT ON public.vagas TO authenticated;
GRANT ALL ON public.vagas TO service_role;
