CREATE OR REPLACE FUNCTION public.trg_audit_candidatos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _old jsonb;
  _new jsonb;
BEGIN
  _old := CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN jsonb_build_object(
    'status', OLD.status,
    'nome', OLD.nome_completo
  ) END;
  _new := CASE WHEN TG_OP IN ('UPDATE','INSERT') THEN jsonb_build_object(
    'status', NEW.status,
    'nome', NEW.nome_completo
  ) END;
  INSERT INTO public.audit_log(user_id, acao, tabela, registro_id, dados_anteriores, dados_novos)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id), _old, _new);
  RETURN COALESCE(NEW, OLD);
END $function$;