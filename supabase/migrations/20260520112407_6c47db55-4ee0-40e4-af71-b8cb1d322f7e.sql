REVOKE EXECUTE ON FUNCTION public.ead_recomendados_por_gap(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ead_recomendados_por_gap(uuid) TO authenticated;