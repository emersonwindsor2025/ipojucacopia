
-- Desacoplar empresas.user_id de auth.users (mesmo padrão de candidatos)
ALTER TABLE public.empresas DROP CONSTRAINT IF EXISTS empresas_user_id_fkey;

-- Flag de ativação de conta
ALTER TABLE public.empresas ADD COLUMN IF NOT EXISTS conta_ativa boolean NOT NULL DEFAULT false;

-- Policy permitindo Secretaria/Admin inserir empresas (a policy de owner já cobre o caso self)
DROP POLICY IF EXISTS "Secretaria can insert empresas" ON public.empresas;
CREATE POLICY "Secretaria can insert empresas"
ON public.empresas FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Secretaria can update empresas" ON public.empresas;
CREATE POLICY "Secretaria can update empresas"
ON public.empresas FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Secretaria can view empresas" ON public.empresas;
CREATE POLICY "Secretaria can view empresas"
ON public.empresas FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));
