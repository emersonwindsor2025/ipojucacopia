
-- 1) Fix search_path on user-defined functions
ALTER FUNCTION public.touch_atualizado_em() SET search_path = public;
ALTER FUNCTION public.ead_nivel(integer) SET search_path = public;

-- 2) Restrict ead-videos SELECT to enrolled candidates (or admin/secretaria)
DROP POLICY IF EXISTS "ead-videos read auth" ON storage.objects;
CREATE POLICY "ead-videos read enrolled"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'ead-videos'
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'secretaria'::app_role)
    OR EXISTS (
      SELECT 1
      FROM public.ead_aulas a
      JOIN public.ead_modulos m ON m.id = a.modulo_id
      JOIN public.ead_matriculas mt ON mt.curso_id = m.curso_id
      JOIN public.candidatos c ON c.id = mt.candidato_id
      WHERE a.storage_path = storage.objects.name
        AND c.user_id = auth.uid()
    )
  )
);

-- 3) Allow candidates to update/delete their own CVs
CREATE POLICY "Candidato can update own cv"
ON storage.objects FOR UPDATE
USING (bucket_id = 'curriculos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Candidato can delete own cv"
ON storage.objects FOR DELETE
USING (bucket_id = 'curriculos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 4) Tighten documentos-mutirao bucket: size limit + mime allowlist
UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp']
WHERE id = 'documentos-mutirao';

-- 5) Allow authenticated candidates to read active behavioral questions
CREATE POLICY "Authenticated can view active questions"
ON public.questionario_questoes FOR SELECT
TO authenticated
USING (ativo = true);
