-- Revoga acesso da role 'public' (que inclui anon) às funções SECURITY DEFINER
REVOKE EXECUTE ON FUNCTION public.check_candidato_email(text) FROM public;
REVOKE EXECUTE ON FUNCTION public.check_mutirao_rate_limit(text) FROM public;

-- Cria função trigger para rate-limit no INSERT de cadastros_mutirao
CREATE OR REPLACE FUNCTION public.trg_check_mutirao_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Se o IP não está definido, permite o cadastro
    IF NEW.ip_address IS NULL OR NEW.ip_address = '' THEN
        RETURN NEW;
    END IF;

    -- Verifica se o IP excedeu o limite
    IF NOT public.check_mutirao_rate_limit(NEW.ip_address) THEN
        RAISE EXCEPTION 'Limite de cadastros excedido para este IP. Tente novamente em 1 hora.'
            USING ERRCODE = 'P0001';
    END IF;

    -- Registra o IP para contagem
    INSERT INTO public.mutirao_rate_limit (ip_address) VALUES (NEW.ip_address);

    RETURN NEW;
END;
$$;

-- Remove trigger anterior caso exista
DROP TRIGGER IF EXISTS mutirao_rate_limit_trigger ON public.cadastros_mutirao;

-- Aplica o trigger BEFORE INSERT
CREATE TRIGGER mutirao_rate_limit_trigger
    BEFORE INSERT ON public.cadastros_mutirao
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_check_mutirao_rate_limit();