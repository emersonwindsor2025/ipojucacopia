
-- Índice de suporte
CREATE INDEX IF NOT EXISTS idx_candidato_cbo_sug_confirmados
  ON public.candidato_cbo_sugestoes (candidato_id, status, prioridade);

-- Unique parcial: cada candidato só pode ter 1 confirmado por prioridade (1..3)
DROP INDEX IF EXISTS uniq_candidato_cbo_confirmado_prioridade;
CREATE UNIQUE INDEX uniq_candidato_cbo_confirmado_prioridade
  ON public.candidato_cbo_sugestoes (candidato_id, prioridade)
  WHERE status = 'confirmado';

-- Trigger: no máximo 3 CBOs confirmados por candidato + prioridade dentro de 1..3
CREATE OR REPLACE FUNCTION public.trg_candidato_cbo_limite_confirmados()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  qtd int;
BEGIN
  IF NEW.status = 'confirmado' THEN
    IF NEW.prioridade IS NULL OR NEW.prioridade < 1 OR NEW.prioridade > 3 THEN
      RAISE EXCEPTION 'Prioridade de CBO confirmado deve ser 1, 2 ou 3 (recebido: %)', NEW.prioridade;
    END IF;
    SELECT COUNT(*) INTO qtd
      FROM public.candidato_cbo_sugestoes
     WHERE candidato_id = NEW.candidato_id
       AND status = 'confirmado'
       AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);
    IF qtd >= 3 THEN
      RAISE EXCEPTION 'Candidato já possui 3 CBOs confirmados. Remova um antes de adicionar outro.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS candidato_cbo_limite_confirmados ON public.candidato_cbo_sugestoes;
CREATE TRIGGER candidato_cbo_limite_confirmados
  BEFORE INSERT OR UPDATE ON public.candidato_cbo_sugestoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_candidato_cbo_limite_confirmados();

-- Trigger: sincroniza candidatos.cbo_codigo com o CBO de prioridade=1 confirmado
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
         origem_cbo = CASE WHEN novo_codigo IS NOT NULL THEN 'manual_multi' ELSE origem_cbo END
   WHERE id = cid
     AND COALESCE(cbo_codigo,'') IS DISTINCT FROM COALESCE(novo_codigo,'');
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS candidato_cbo_sync_principal ON public.candidato_cbo_sugestoes;
CREATE TRIGGER candidato_cbo_sync_principal
  AFTER INSERT OR UPDATE OR DELETE ON public.candidato_cbo_sugestoes
  FOR EACH ROW EXECUTE FUNCTION public.trg_candidato_cbo_sync_principal();
