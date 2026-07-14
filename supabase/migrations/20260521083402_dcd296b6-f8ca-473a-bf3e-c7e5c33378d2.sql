
-- Tabela de cadastros do mutirão
CREATE TABLE public.cadastros_mutirao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE,
  nome text NOT NULL,
  cpf text NOT NULL,
  telefone text NOT NULL,
  email text,
  cep text NOT NULL,
  rua text NOT NULL,
  numero text NOT NULL,
  complemento text,
  bairro text NOT NULL,
  cidade text NOT NULL,
  uf text NOT NULL,
  doc_identidade_url text,
  comprovante_residencia_url text,
  curriculo_url text,
  status text NOT NULL DEFAULT 'aguardando_verificacao',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_cadastros_mutirao_cpf ON public.cadastros_mutirao(cpf);
CREATE INDEX idx_cadastros_mutirao_created ON public.cadastros_mutirao(created_at DESC);

ALTER TABLE public.cadastros_mutirao ENABLE ROW LEVEL SECURITY;

-- Insert público (sem login)
CREATE POLICY "Qualquer um pode se cadastrar no mutirão"
ON public.cadastros_mutirao FOR INSERT
WITH CHECK (true);

-- Apenas admin/secretaria leem
CREATE POLICY "Admin e secretaria veem cadastros do mutirão"
ON public.cadastros_mutirao FOR SELECT
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'secretaria')
);

CREATE POLICY "Admin e secretaria atualizam cadastros do mutirão"
ON public.cadastros_mutirao FOR UPDATE
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'secretaria')
);

-- Bucket privado para documentos
INSERT INTO storage.buckets (id, name, public)
VALUES ('documentos-mutirao', 'documentos-mutirao', false)
ON CONFLICT (id) DO NOTHING;

-- Upload público (anon) no bucket
CREATE POLICY "Upload público no bucket mutirão"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'documentos-mutirao');

-- Leitura apenas admin/secretaria
CREATE POLICY "Admin e secretaria leem documentos do mutirão"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'documentos-mutirao'
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'secretaria')
  )
);
