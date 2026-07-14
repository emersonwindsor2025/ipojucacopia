CREATE OR REPLACE FUNCTION public.get_candidatos_count()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COUNT(*)::integer FROM public.candidatos WHERE status = 'ativo';
$$;