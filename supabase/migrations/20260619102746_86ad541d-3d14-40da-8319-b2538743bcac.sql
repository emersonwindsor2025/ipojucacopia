
CREATE OR REPLACE FUNCTION public.verificar_triagem_secoes(p_vaga_id uuid)
RETURNS TABLE(
  regra text,
  candidato_id uuid,
  nome text,
  cbo_codigo text,
  relevancia_ocupacional numeric,
  secao text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vaga_cbo text;
BEGIN
  IF NOT (public.has_role(auth.uid(),'secretaria') OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT v.cbo_codigo INTO v_vaga_cbo FROM public.vagas v WHERE v.id = p_vaga_id;

  RETURN QUERY
  WITH t AS (
    SELECT * FROM public.triagem_vaga(p_vaga_id)
  )
  -- Regra 1: sem CBO confirmado deve ir para 'cbo_pendente'
  SELECT
    'sem_cbo_fora_de_cbo_pendente'::text AS regra,
    t.candidato_id, t.nome, t.cbo_codigo, t.relevancia_ocupacional, t.secao
  FROM t
  WHERE (t.cbo_codigo IS NULL OR t.cbo_codigo = '')
    AND t.secao <> 'cbo_pendente'

  UNION ALL

  -- Regra 2: sem relação ocupacional não pode estar em 'no_perfil'
  -- (só aplica quando a vaga tem CBO definido — sem CBO de vaga, não há como comparar)
  SELECT
    'sem_relacao_dentro_de_no_perfil'::text AS regra,
    t.candidato_id, t.nome, t.cbo_codigo, t.relevancia_ocupacional, t.secao
  FROM t
  WHERE v_vaga_cbo IS NOT NULL AND v_vaga_cbo <> ''
    AND t.secao = 'no_perfil'
    AND (t.relevancia_ocupacional IS NULL OR t.relevancia_ocupacional < 0.55);
END;
$$;

GRANT EXECUTE ON FUNCTION public.verificar_triagem_secoes(uuid) TO authenticated;
