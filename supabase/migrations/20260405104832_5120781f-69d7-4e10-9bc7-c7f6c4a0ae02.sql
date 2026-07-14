
-- Drop existing trigger first
DROP TRIGGER IF EXISTS on_auth_user_created_link_candidato ON auth.users;

-- Recreate function with LOWER() and handling imported candidates (user_id = id)
CREATE OR REPLACE FUNCTION public.handle_new_user_link_candidato()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.candidatos
  SET 
    user_id = NEW.id,
    conta_ativa = true
  WHERE 
    LOWER(email) = LOWER(NEW.email) 
    AND (user_id IS NULL OR user_id = id);
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created_link_candidato
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_link_candidato();

-- Update check function to handle imported candidates too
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
      'conta_ativa', COALESCE(c.conta_ativa, false),
      'como_chamar', c.como_chamar,
      'is_imported', (c.user_id = c.id)
    )
    FROM public.candidatos c
    WHERE LOWER(c.email) = LOWER(p_email) AND c.status = 'ativo'
    LIMIT 1),
    '{"exists": false}'::jsonb
  )
$$;
