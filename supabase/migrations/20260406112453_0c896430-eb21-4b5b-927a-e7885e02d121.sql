
-- Criar bucket para currículos
INSERT INTO storage.buckets (id, name, public)
VALUES ('curriculos', 'curriculos', false)
ON CONFLICT (id) DO NOTHING;

-- Política: candidato pode fazer upload do próprio currículo
CREATE POLICY "Candidato can upload own cv"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'curriculos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Política: candidato pode ver próprio currículo
CREATE POLICY "Candidato can view own cv"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'curriculos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Política: secretaria pode gerenciar todos os currículos
CREATE POLICY "Secretaria can manage all cvs"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'curriculos'
  AND public.has_role(auth.uid(), 'secretaria'::public.app_role)
);

-- Política: admin pode gerenciar todos os currículos
CREATE POLICY "Admin can manage all cvs"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'curriculos'
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);
