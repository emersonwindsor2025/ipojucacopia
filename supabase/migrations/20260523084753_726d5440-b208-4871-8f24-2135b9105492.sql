-- Adapta para a estrutura existente (acao/tabela/registro_id/dados_anteriores/dados_novos/criado_em)

CREATE OR REPLACE FUNCTION public.log_audit_event(
  _acao text,
  _tabela text,
  _registro_id uuid DEFAULT NULL,
  _dados_anteriores jsonb DEFAULT NULL,
  _dados_novos jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;
  INSERT INTO public.audit_log(user_id, acao, tabela, registro_id, dados_anteriores, dados_novos)
  VALUES (auth.uid(), _acao, _tabela, _registro_id, _dados_anteriores, _dados_novos)
  RETURNING id INTO _id;
  RETURN _id;
END $$;

GRANT EXECUTE ON FUNCTION public.log_audit_event(text, text, uuid, jsonb, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.trg_audit_candidatos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _old jsonb;
  _new jsonb;
BEGIN
  _old := CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN jsonb_build_object(
    'status', OLD.status, 'nome', OLD.nome, 'cpf_mascarado', regexp_replace(COALESCE(OLD.cpf,''), '\d(?=\d{2})', '*', 'g')
  ) END;
  _new := CASE WHEN TG_OP IN ('UPDATE','INSERT') THEN jsonb_build_object(
    'status', NEW.status, 'nome', NEW.nome, 'cpf_mascarado', regexp_replace(COALESCE(NEW.cpf,''), '\d(?=\d{2})', '*', 'g')
  ) END;
  INSERT INTO public.audit_log(user_id, acao, tabela, registro_id, dados_anteriores, dados_novos)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id), _old, _new);
  RETURN COALESCE(NEW, OLD);
END $$;

DROP TRIGGER IF EXISTS audit_candidatos_changes ON public.candidatos;
CREATE TRIGGER audit_candidatos_changes
AFTER INSERT OR UPDATE OR DELETE ON public.candidatos
FOR EACH ROW EXECUTE FUNCTION public.trg_audit_candidatos();