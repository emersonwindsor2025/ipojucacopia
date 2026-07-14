
ALTER FUNCTION public.ead_set_updated_at() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.ead_recalc_matricula(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ead_check_conquistas(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ead_after_progresso() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ead_recalc_matricula(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ead_check_conquistas(uuid) TO authenticated;
