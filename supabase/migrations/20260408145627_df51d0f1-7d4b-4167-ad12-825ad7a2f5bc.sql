
-- Fix the view to use SECURITY INVOKER instead of SECURITY DEFINER
ALTER VIEW public.vw_empresa_responsavel_seguro SET (security_invoker = true);
