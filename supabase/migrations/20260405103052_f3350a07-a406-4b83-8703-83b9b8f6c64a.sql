
-- 1. Add conta_ativa column
ALTER TABLE public.candidatos ADD COLUMN IF NOT EXISTS conta_ativa boolean DEFAULT false;

-- 2. Create function to link new auth user to existing candidato by email
CREATE OR REPLACE FUNCTION public.handle_new_user_link_candidato()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.candidatos
  SET user_id = NEW.id, conta_ativa = true
  WHERE email = NEW.email AND (user_id = id OR user_id IS NULL);
  RETURN NEW;
END;
$$;

-- 3. Create trigger on auth.users
CREATE TRIGGER on_auth_user_created_link_candidato
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user_link_candidato();

-- 4. Create a security definer function for email check (avoids exposing PII via RLS)
CREATE OR REPLACE FUNCTION public.check_candidato_email(p_email text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT jsonb_build_object(
      'exists', true,
      'conta_ativa', c.conta_ativa,
      'como_chamar', c.como_chamar
    )
    FROM public.candidatos c
    WHERE c.email = p_email AND c.status = 'ativo'
    LIMIT 1),
    '{"exists": false}'::jsonb
  )
$$;
