
-- 1) Tighten anonymous upload policy on documentos-mutirao bucket
DROP POLICY IF EXISTS "Upload público no bucket mutirão" ON storage.objects;

CREATE POLICY "Upload público no bucket mutirão"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'documentos-mutirao'
  AND name ~ '^[A-Za-z0-9]{4,20}/(doc-identidade|comprovante-residencia|curriculo)\.(pdf|jpg|jpeg|png|webp)$'
);

-- 2) EAD aulas: require authenticated + active enrollment (or admin/secretaria)
DROP POLICY IF EXISTS "Candidato view aulas publicadas" ON public.ead_aulas;

CREATE POLICY "Candidato view aulas matriculadas"
ON public.ead_aulas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.ead_modulos m
    JOIN public.ead_cursos c ON c.id = m.curso_id
    JOIN public.ead_matriculas mt ON mt.curso_id = c.id
    JOIN public.candidatos cand ON cand.id = mt.candidato_id
    WHERE m.id = ead_aulas.modulo_id
      AND c.status = 'publicado'
      AND cand.user_id = auth.uid()
  )
);

-- 3) EAD quiz questões: same enrollment check
DROP POLICY IF EXISTS "Candidato view questoes" ON public.ead_quiz_questoes;

CREATE POLICY "Candidato view questoes matriculado"
ON public.ead_quiz_questoes
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.ead_aulas a
    JOIN public.ead_modulos m ON m.id = a.modulo_id
    JOIN public.ead_cursos c ON c.id = m.curso_id
    JOIN public.ead_matriculas mt ON mt.curso_id = c.id
    JOIN public.candidatos cand ON cand.id = mt.candidato_id
    WHERE a.id = ead_quiz_questoes.aula_id
      AND c.status = 'publicado'
      AND cand.user_id = auth.uid()
  )
);

-- 4) EAD quiz opções (incluindo coluna 'correta'): same enrollment check
DROP POLICY IF EXISTS "Candidato view opcoes" ON public.ead_quiz_opcoes;

CREATE POLICY "Candidato view opcoes matriculado"
ON public.ead_quiz_opcoes
FOR SELECT
TO authenticated
USING (
  EXISTS (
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
  )
);
