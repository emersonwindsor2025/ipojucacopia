-- 1. Remove a política redundante de vagas que sobrepõe a restrição de status
DROP POLICY IF EXISTS "Authenticated can view all vagas" ON public.vagas;

-- 2. Revoga execução da função check_candidato_email para usuários anônimos
REVOKE EXECUTE ON FUNCTION public.check_candidato_email(text) FROM anon;

-- 3. Cria tabela de rate-limit para prevenir spam no formulário do mutirão
CREATE TABLE IF NOT EXISTS public.mutirao_rate_limit (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Índice para limpeza eficiente de registros antigos
CREATE INDEX IF NOT EXISTS idx_mutirao_rate_limit_ip_created 
ON public.mutirao_rate_limit(ip_address, created_at);

-- Habilita RLS na tabela de rate-limit
ALTER TABLE public.mutirao_rate_limit ENABLE ROW LEVEL SECURITY;

-- Remove políticas antigas caso existam (para evitar duplicatas)
DROP POLICY IF EXISTS "Admin manage rate limit" ON public.mutirao_rate_limit;
DROP POLICY IF EXISTS "Secretaria view rate limit" ON public.mutirao_rate_limit;

-- Apenas admin/secretaria pode visualizar logs de rate-limit
CREATE POLICY "Admin manage rate limit"
ON public.mutirao_rate_limit
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Secretaria view rate limit"
ON public.mutirao_rate_limit
FOR SELECT
USING (has_role(auth.uid(), 'secretaria'::app_role));

-- 4. Cria função helper para verificar se IP excedeu o limite (5 cadastros/hora)
CREATE OR REPLACE FUNCTION public.check_mutirao_rate_limit(p_ip text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_count integer;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM public.mutirao_rate_limit
    WHERE ip_address = p_ip
      AND created_at > now() - interval '1 hour';
    
    RETURN v_count < 5;
END;
$$;

-- Revoga acesso público à função de verificação (usada apenas internamente/edge functions)
REVOKE EXECUTE ON FUNCTION public.check_mutirao_rate_limit(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_mutirao_rate_limit(text) FROM authenticated;