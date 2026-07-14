-- 1) Limites e MIME types nos buckets de storage
UPDATE storage.buckets
  SET file_size_limit = 10485760,
      allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp']
WHERE id = 'curriculos';

UPDATE storage.buckets
  SET file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']
WHERE id IN ('avatars','ead-capas');

UPDATE storage.buckets
  SET file_size_limit = 524288000,
      allowed_mime_types = ARRAY['video/mp4','video/webm','video/quicktime']
WHERE id = 'ead-videos';

UPDATE storage.buckets
  SET file_size_limit = 5242880,
      allowed_mime_types = ARRAY['application/pdf']
WHERE id = 'ead-certificados';

-- 2) Validação server-side de CPF e telefone no Mutirão
ALTER TABLE public.cadastros_mutirao
  ADD CONSTRAINT cadastros_mutirao_cpf_format CHECK (cpf ~ '^[0-9]{11}$'),
  ADD CONSTRAINT cadastros_mutirao_telefone_format CHECK (telefone ~ '^[0-9]{10,11}$'),
  ADD CONSTRAINT cadastros_mutirao_cep_format CHECK (cep ~ '^[0-9]{8}$'),
  ADD CONSTRAINT cadastros_mutirao_uf_format CHECK (uf ~ '^[A-Z]{2}$');