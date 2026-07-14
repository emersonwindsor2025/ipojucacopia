
-- Remove broad authenticated SELECT on vagas (was exposing AI/internal columns)
DROP POLICY IF EXISTS "Authenticated can view open vagas" ON public.vagas;

-- Public-safe view: only columns approved for candidates
CREATE OR REPLACE VIEW public.vw_vagas_publicas
WITH (security_invoker=off) AS
SELECT
  id, empresa_id, titulo, descricao, area, nivel, modalidade,
  salario_faixa, status, criado_em, quantidade_vagas,
  mensagem_empresa, beneficios, latitude, longitude,
  cbo_codigo, cbo_titulo, bairro, endereco_trabalho
FROM public.vagas
WHERE status = 'aberta';

GRANT SELECT ON public.vw_vagas_publicas TO authenticated;
REVOKE SELECT ON public.vw_vagas_publicas FROM anon;
