CREATE OR REPLACE VIEW public.vw_empresa_responsavel_seguro
WITH (security_invoker = true)
AS
SELECT
  er.id,
  er.empresa_id,
  er.nome,
  er.cargo,
  er.email,
  er.telefone,
  er.cpf,
  er.criado_em
FROM public.empresa_responsavel er;

COMMENT ON VIEW public.vw_empresa_responsavel_seguro IS
  'Secure representative view that respects RLS; direct access to CPF is limited to admins and owning companies.';