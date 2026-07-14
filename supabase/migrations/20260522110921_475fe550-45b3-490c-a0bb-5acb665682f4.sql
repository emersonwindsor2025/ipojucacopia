
-- Função pública para consultar status do cadastro do mutirão por protocolo + CPF
CREATE OR REPLACE FUNCTION public.consultar_status_mutirao(
  _protocolo text,
  _cpf text
)
RETURNS TABLE (
  protocolo text,
  nome text,
  status text,
  extracao_status text,
  extracao_erro text,
  created_at timestamptz,
  verificado_em timestamptz,
  candidato_ativado boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.protocolo,
    c.nome,
    c.status,
    c.extracao_status,
    c.extracao_erro,
    c.created_at,
    c.verificado_em,
    (c.candidato_id IS NOT NULL) AS candidato_ativado
  FROM public.cadastros_mutirao c
  WHERE c.protocolo = upper(trim(_protocolo))
    AND c.cpf = regexp_replace(_cpf, '\D', '', 'g')
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.consultar_status_mutirao(text, text) TO anon, authenticated;
