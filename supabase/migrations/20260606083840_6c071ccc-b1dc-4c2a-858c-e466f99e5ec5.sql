
-- 1) EAD Quiz: prevent candidates from reading the 'correta' column
DROP POLICY IF EXISTS "Candidato view opcoes matriculado" ON public.ead_quiz_opcoes;

-- Recreate the safe view as SECURITY DEFINER with the matricula check embedded
DROP VIEW IF EXISTS public.vw_ead_quiz_opcoes_aluno;
CREATE VIEW public.vw_ead_quiz_opcoes_aluno
WITH (security_invoker = false)
AS
SELECT o.id, o.questao_id, o.texto, o.ordem
FROM public.ead_quiz_opcoes o
WHERE EXISTS (
  SELECT 1
  FROM public.ead_quiz_questoes q
  JOIN public.ead_aulas a ON a.id = q.aula_id
  JOIN public.ead_modulos m ON m.id = a.modulo_id
  JOIN public.ead_cursos c ON c.id = m.curso_id
  JOIN public.ead_matriculas mt ON mt.curso_id = c.id
  JOIN public.candidatos cand ON cand.id = mt.candidato_id
  WHERE q.id = o.questao_id
    AND c.status = 'publicado'
    AND cand.user_id = auth.uid()
);

GRANT SELECT ON public.vw_ead_quiz_opcoes_aluno TO authenticated;

-- 2) Vagas: remove public anon exposure of internal AI fields
DROP POLICY IF EXISTS "Public can view open vagas" ON public.vagas;

-- Public-safe view exposing only non-sensitive columns
DROP VIEW IF EXISTS public.vw_vagas_publicas;
CREATE VIEW public.vw_vagas_publicas
WITH (security_invoker = false)
AS
SELECT
  id, empresa_id, titulo, descricao, area, nivel, modalidade,
  salario_faixa, beneficios, quantidade_vagas, mensagem_empresa,
  bairro, endereco_trabalho, latitude, longitude,
  cbo_codigo, cbo_titulo, criado_em, status
FROM public.vagas
WHERE status = 'aberta';

GRANT SELECT ON public.vw_vagas_publicas TO anon, authenticated;
