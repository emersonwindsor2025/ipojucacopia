
-- 1) Trigger candidaturas
CREATE OR REPLACE FUNCTION public.bloquear_update_campos_secretaria_candidaturas()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'secretaria') THEN
    RETURN NEW;
  END IF;
  IF NEW.parecer_secretaria IS DISTINCT FROM OLD.parecer_secretaria
     OR NEW.etapa IS DISTINCT FROM OLD.etapa
     OR NEW.score_ia IS DISTINCT FROM OLD.score_ia
     OR NEW.score_detalhes IS DISTINCT FROM OLD.score_detalhes
     OR NEW.encaminhado_em IS DISTINCT FROM OLD.encaminhado_em THEN
    RAISE EXCEPTION 'Empresa nao pode alterar campos reservados a secretaria';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_bloquear_campos_secretaria_candidaturas ON public.candidaturas;
CREATE TRIGGER trg_bloquear_campos_secretaria_candidaturas
BEFORE UPDATE ON public.candidaturas
FOR EACH ROW EXECUTE FUNCTION public.bloquear_update_campos_secretaria_candidaturas();

-- 2) perfil_comportamental_vaga
DROP POLICY IF EXISTS "Authenticated can view perfil vaga" ON public.perfil_comportamental_vaga;
CREATE POLICY "Empresa dona pode ver perfil vaga"
ON public.perfil_comportamental_vaga FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.vagas v JOIN public.empresas e ON e.id = v.empresa_id
               WHERE v.id = perfil_comportamental_vaga.vaga_id AND e.user_id = auth.uid()));
CREATE POLICY "Secretaria pode ver perfil vaga"
ON public.perfil_comportamental_vaga FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'secretaria'));

-- 3) questionario_questoes
DROP POLICY IF EXISTS "Authenticated can view active questions" ON public.questionario_questoes;
CREATE POLICY "Secretaria admin podem ver questoes completas"
ON public.questionario_questoes FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'secretaria'));

CREATE OR REPLACE VIEW public.vw_questionario_questoes_publicas
WITH (security_invoker = true) AS
SELECT id, ordem, metodologia, dimensao, enunciado,
       opcao_a, opcao_b, opcao_c, opcao_d, ativo
FROM public.questionario_questoes
WHERE ativo = true;
GRANT SELECT ON public.vw_questionario_questoes_publicas TO authenticated, anon;

-- 4) Ownership guard em calcular_perfil_comportamental
CREATE OR REPLACE FUNCTION public.calcular_perfil_comportamental(p_avaliacao_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_candidato_id uuid;
  v_soma_d numeric := 0; v_soma_i numeric := 0; v_soma_s numeric := 0; v_soma_c numeric := 0;
  v_soma_abertura numeric := 0; v_soma_consciencia numeric := 0;
  v_soma_extroversao numeric := 0; v_soma_agradabilidade numeric := 0; v_soma_neuroticismo numeric := 0;
  v_score_d numeric; v_score_i numeric; v_score_s numeric; v_score_c numeric;
  v_bf_abertura numeric; v_bf_consciencia numeric; v_bf_extroversao numeric;
  v_bf_agradabilidade numeric; v_bf_neuroticismo numeric;
  v_perfil_primario text; v_perfil_secundario text;
  v_max_score numeric; v_second_score numeric;
  v_risco text; v_vagas text[]; v_perfil_id uuid; r record;
BEGIN
  IF NOT (
    EXISTS (SELECT 1 FROM public.avaliacoes_comportamentais a
            JOIN public.candidatos c ON c.id = a.candidato_id
            WHERE a.id = p_avaliacao_id AND c.user_id = auth.uid())
    OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'secretaria')
  ) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  SELECT candidato_id INTO v_candidato_id FROM avaliacoes_comportamentais WHERE id = p_avaliacao_id;

  FOR r IN SELECT q.metodologia, rc.resposta_escolhida, q.score_a, q.score_b, q.score_c, q.score_d
           FROM respostas_comportamentais rc JOIN questionario_questoes q ON q.id = rc.questao_id
           WHERE rc.avaliacao_id = p_avaliacao_id AND q.metodologia = 'DISC' LOOP
    IF r.resposta_escolhida = 'A' THEN
      v_soma_d := v_soma_d + COALESCE((r.score_a->>'D')::numeric, 0);
      v_soma_i := v_soma_i + COALESCE((r.score_a->>'I')::numeric, 0);
      v_soma_s := v_soma_s + COALESCE((r.score_a->>'S')::numeric, 0);
      v_soma_c := v_soma_c + COALESCE((r.score_a->>'C')::numeric, 0);
    ELSIF r.resposta_escolhida = 'B' THEN
      v_soma_d := v_soma_d + COALESCE((r.score_b->>'D')::numeric, 0);
      v_soma_i := v_soma_i + COALESCE((r.score_b->>'I')::numeric, 0);
      v_soma_s := v_soma_s + COALESCE((r.score_b->>'S')::numeric, 0);
      v_soma_c := v_soma_c + COALESCE((r.score_b->>'C')::numeric, 0);
    ELSIF r.resposta_escolhida = 'C' THEN
      v_soma_d := v_soma_d + COALESCE((r.score_c->>'D')::numeric, 0);
      v_soma_i := v_soma_i + COALESCE((r.score_c->>'I')::numeric, 0);
      v_soma_s := v_soma_s + COALESCE((r.score_c->>'S')::numeric, 0);
      v_soma_c := v_soma_c + COALESCE((r.score_c->>'C')::numeric, 0);
    ELSIF r.resposta_escolhida = 'D' THEN
      v_soma_d := v_soma_d + COALESCE((r.score_d->>'D')::numeric, 0);
      v_soma_i := v_soma_i + COALESCE((r.score_d->>'I')::numeric, 0);
      v_soma_s := v_soma_s + COALESCE((r.score_d->>'S')::numeric, 0);
      v_soma_c := v_soma_c + COALESCE((r.score_d->>'C')::numeric, 0);
    END IF;
  END LOOP;

  v_score_d := ROUND(LEAST((v_soma_d / 21.0) * 100, 100), 1);
  v_score_i := ROUND(LEAST((v_soma_i / 21.0) * 100, 100), 1);
  v_score_s := ROUND(LEAST((v_soma_s / 21.0) * 100, 100), 1);
  v_score_c := ROUND(LEAST((v_soma_c / 21.0) * 100, 100), 1);

  v_max_score := GREATEST(v_score_d, v_score_i, v_score_s, v_score_c);
  v_perfil_primario := CASE
    WHEN v_score_d = v_max_score THEN 'executor'
    WHEN v_score_i = v_max_score THEN 'comunicador'
    WHEN v_score_s = v_max_score THEN 'planejador'
    ELSE 'analista' END;

  v_second_score := CASE v_perfil_primario
    WHEN 'executor' THEN GREATEST(v_score_i, v_score_s, v_score_c)
    WHEN 'comunicador' THEN GREATEST(v_score_d, v_score_s, v_score_c)
    WHEN 'planejador' THEN GREATEST(v_score_d, v_score_i, v_score_c)
    ELSE GREATEST(v_score_d, v_score_i, v_score_s) END;
  v_perfil_secundario := CASE
    WHEN v_perfil_primario != 'executor' AND v_score_d = v_second_score THEN 'executor'
    WHEN v_perfil_primario != 'comunicador' AND v_score_i = v_second_score THEN 'comunicador'
    WHEN v_perfil_primario != 'planejador' AND v_score_s = v_second_score THEN 'planejador'
    ELSE 'analista' END;

  FOR r IN SELECT q.dimensao, rc.resposta_escolhida, q.score_a, q.score_b, q.score_c, q.score_d
           FROM respostas_comportamentais rc JOIN questionario_questoes q ON q.id = rc.questao_id
           WHERE rc.avaliacao_id = p_avaliacao_id AND q.metodologia = 'BIG5' LOOP
    DECLARE v_val numeric;
    BEGIN
      IF r.resposta_escolhida = 'A' THEN v_val := COALESCE((r.score_a->>r.dimensao)::numeric, 0);
      ELSIF r.resposta_escolhida = 'B' THEN v_val := COALESCE((r.score_b->>r.dimensao)::numeric, 0);
      ELSIF r.resposta_escolhida = 'C' THEN v_val := COALESCE((r.score_c->>r.dimensao)::numeric, 0);
      ELSE v_val := COALESCE((r.score_d->>r.dimensao)::numeric, 0); END IF;
      CASE r.dimensao
        WHEN 'abertura' THEN v_soma_abertura := v_soma_abertura + v_val;
        WHEN 'consciencia' THEN v_soma_consciencia := v_soma_consciencia + v_val;
        WHEN 'extroversao' THEN v_soma_extroversao := v_soma_extroversao + v_val;
        WHEN 'agradabilidade' THEN v_soma_agradabilidade := v_soma_agradabilidade + v_val;
        WHEN 'neuroticismo' THEN v_soma_neuroticismo := v_soma_neuroticismo + v_val;
        ELSE NULL; END CASE;
    END;
  END LOOP;

  v_bf_abertura := ROUND(LEAST((v_soma_abertura / 24.0) * 100, 100), 1);
  v_bf_consciencia := ROUND(LEAST((v_soma_consciencia / 24.0) * 100, 100), 1);
  v_bf_extroversao := ROUND(LEAST((v_soma_extroversao / 24.0) * 100, 100), 1);
  v_bf_agradabilidade := ROUND(LEAST((v_soma_agradabilidade / 24.0) * 100, 100), 1);
  v_bf_neuroticismo := ROUND(LEAST((v_soma_neuroticismo / 24.0) * 100, 100), 1);

  v_risco := CASE WHEN v_bf_neuroticismo > 70 THEN 'alto'
                  WHEN v_bf_neuroticismo > 50 THEN 'medio' ELSE 'baixo' END;
  v_vagas := ARRAY[]::text[];

  DELETE FROM perfis_comportamentais WHERE avaliacao_id = p_avaliacao_id;

  INSERT INTO perfis_comportamentais (
    avaliacao_id, candidato_id, score_d, score_i, score_s, score_c,
    bf_abertura, bf_consciencia, bf_extroversao, bf_agradabilidade, bf_neuroticismo,
    perfil_primario, perfil_secundario, risco_global, vagas_recomendadas
  ) VALUES (
    p_avaliacao_id, v_candidato_id, v_score_d, v_score_i, v_score_s, v_score_c,
    v_bf_abertura, v_bf_consciencia, v_bf_extroversao, v_bf_agradabilidade, v_bf_neuroticismo,
    v_perfil_primario, v_perfil_secundario, v_risco, v_vagas
  ) RETURNING id INTO v_perfil_id;

  UPDATE avaliacoes_comportamentais SET status = 'concluida', concluido_em = now() WHERE id = p_avaliacao_id;
  RETURN v_perfil_id;
END;
$function$;
