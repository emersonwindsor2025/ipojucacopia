-- Permitir uploads públicos (anônimos) no bucket documentos-mutirao
CREATE POLICY "Public insert mutirao docs"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'documentos-mutirao');
