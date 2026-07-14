
CREATE OR REPLACE FUNCTION public.validar_certificado_ead(_codigo text)
RETURNS TABLE (codigo text, emitido_em timestamptz, curso_titulo text, candidato_nome text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT cert.codigo, cert.emitido_em, cur.titulo AS curso_titulo, cand.nome_completo AS candidato_nome
  FROM public.ead_certificados cert
  JOIN public.ead_matriculas m ON m.id = cert.matricula_id
  JOIN public.ead_cursos cur ON cur.id = m.curso_id
  JOIN public.candidatos cand ON cand.id = m.candidato_id
  WHERE cert.codigo = _codigo
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.validar_certificado_ead(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validar_certificado_ead(text) TO anon, authenticated;
