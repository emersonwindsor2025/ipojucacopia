-- 1) Amplia constraint para aceitar 'manual_multi' (defesa em profundidade)
ALTER TABLE public.candidatos DROP CONSTRAINT IF EXISTS candidatos_origem_cbo_check;
ALTER TABLE public.candidatos
  ADD CONSTRAINT candidatos_origem_cbo_check
  CHECK (origem_cbo IS NULL OR origem_cbo IN ('autodeclarado','manual','ia_confirmado','importado','manual_multi'));

-- 2) Corrige o trigger para usar 'manual' (valor original válido), mantendo compat
CREATE OR REPLACE FUNCTION public.trg_candidato_cbo_sync_principal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cid uuid;
  novo_codigo text;
  novo_titulo text;
BEGIN
  cid := COALESCE(NEW.candidato_id, OLD.candidato_id);
  SELECT cbo_codigo, cbo_titulo
    INTO novo_codigo, novo_titulo
    FROM public.candidato_cbo_sugestoes
   WHERE candidato_id = cid
     AND status = 'confirmado'
     AND prioridade = 1
   LIMIT 1;

  UPDATE public.candidatos
     SET cbo_codigo = novo_codigo,
         cbo_titulo = novo_titulo,
         origem_cbo = CASE WHEN novo_codigo IS NOT NULL THEN 'manual' ELSE origem_cbo END
   WHERE id = cid
     AND COALESCE(cbo_codigo,'') IS DISTINCT FROM COALESCE(novo_codigo,'');
   RETURN NULL;
END;
$$;