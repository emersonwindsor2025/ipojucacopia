
CREATE OR REPLACE FUNCTION public.triagem_vaga(p_vaga_id uuid)
 RETURNS TABLE(candidato_id uuid, nome text, telefone text, cbo_codigo text, cbo_titulo text, escolaridade text, distancia_km numeric, score_objetivo integer, partes_objetivas jsonb, score_comportamental integer, score_consolidado integer, estado text, alertas text[], perfil_candidato jsonb, ja_convidado boolean, status_convite text, tem_perfil boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_vaga RECORD;
  v_alvo RECORD;
  v_cfg RECORD;
  v_peso_obj numeric;
  v_peso_com numeric;
  v_dist_max integer;
  v_pesos_vaga jsonb;
  v_kw text;
BEGIN
  IF NOT (public.has_role(auth.uid(),'secretaria') OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT * INTO v_vaga FROM public.vagas WHERE id = p_vaga_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'vaga não encontrada'; END IF;

  SELECT * INTO v_alvo FROM public.perfil_comportamental_vaga WHERE vaga_id = p_vaga_id LIMIT 1;
  SELECT * INTO v_cfg FROM public.triagem_config ORDER BY atualizado_em DESC LIMIT 1;
  v_peso_obj := COALESCE(v_cfg.peso_objetivo, 0.7);
  v_peso_com := COALESCE(v_cfg.peso_comportamental, 0.3);
  v_dist_max := COALESCE(v_cfg.distancia_max_km, 35);

  v_pesos_vaga := v_vaga.pesos_match;
  IF v_pesos_vaga IS NOT NULL AND (v_pesos_vaga ? 'tecnico') AND (v_pesos_vaga ? 'comportamental') THEN
    DECLARE
      v_t numeric := COALESCE((v_pesos_vaga->>'tecnico')::numeric, 0);
      v_c numeric := COALESCE((v_pesos_vaga->>'comportamental')::numeric, 0);
      v_terr numeric := COALESCE((v_pesos_vaga->>'territorial')::numeric, 0);
      v_obj numeric; v_soma numeric;
    BEGIN
      v_obj := v_t + v_terr; v_soma := v_obj + v_c;
      IF v_soma > 0 THEN v_peso_obj := v_obj / v_soma; v_peso_com := v_c / v_soma; END IF;
    END;
  END IF;

  v_kw := lower(trim(COALESCE(v_vaga.cbo_titulo, v_vaga.titulo, '')));

  RETURN QUERY
  WITH base AS (
    SELECT
      c.id AS candidato_id, c.nome_completo AS nome, c.telefone,
      c.cbo_codigo, c.cbo_titulo, c.escolaridade,
      c.latitude, c.longitude,
      -- Normaliza skills/cursos (que podem ser text[] ou text) para text
      CASE
        WHEN c.skills IS NULL THEN NULL
        WHEN pg_typeof(c.skills)::text = 'text[]' THEN array_to_string(c.skills::text[], ' ')
        ELSE c.skills::text
      END AS skills_txt,
      CASE
        WHEN c.cursos_tecnicos IS NULL THEN NULL
        WHEN pg_typeof(c.cursos_tecnicos)::text = 'text[]' THEN array_to_string(c.cursos_tecnicos::text[], ' ')
        ELSE c.cursos_tecnicos::text
      END AS cursos_txt,
      c.experiencia_profissional,
      c.curso_desejado, c.area_atuacao_desejada,
      c.skills, c.cursos_tecnicos,
      CASE
        WHEN c.latitude IS NULL OR c.longitude IS NULL
          OR v_vaga.latitude IS NULL OR v_vaga.longitude IS NULL THEN NULL
        ELSE round((6371 * 2 * asin(sqrt(
            power(sin(radians((c.latitude - v_vaga.latitude)/2)), 2) +
            cos(radians(v_vaga.latitude)) * cos(radians(c.latitude)) *
            power(sin(radians((c.longitude - v_vaga.longitude)/2)), 2)
          )))::numeric, 2)
      END AS dist_km
    FROM public.candidatos c
    WHERE c.status = 'ativo'
  ),
  perfil AS (
    SELECT DISTINCT ON (p.candidato_id)
      p.candidato_id, p.score_d, p.score_i, p.score_s, p.score_c,
      p.perfil_primario, p.perfil_secundario,
      p.bf_abertura, p.bf_consciencia, p.bf_extroversao, p.bf_agradabilidade, p.bf_neuroticismo
    FROM public.perfis_comportamentais p
    ORDER BY p.candidato_id, p.criado_em DESC
  ),
  pontos AS (
    SELECT b.*,
      CASE
        WHEN v_vaga.cbo_codigo IS NOT NULL AND b.cbo_codigo = v_vaga.cbo_codigo THEN 40
        WHEN v_vaga.cbo_codigo IS NOT NULL AND b.cbo_codigo IS NOT NULL
             AND left(b.cbo_codigo,4) = left(v_vaga.cbo_codigo,4) THEN 30
        WHEN v_vaga.cbo_titulo IS NOT NULL AND b.cbo_titulo IS NOT NULL
             AND lower(b.cbo_titulo) = lower(v_vaga.cbo_titulo) THEN 32
        WHEN v_kw <> '' AND b.cbo_titulo IS NOT NULL
             AND lower(b.cbo_titulo) ILIKE '%'||v_kw||'%' THEN 26
        WHEN v_kw <> '' AND b.area_atuacao_desejada IS NOT NULL
             AND lower(b.area_atuacao_desejada) ILIKE '%'||v_kw||'%' THEN 24
        WHEN v_kw <> '' AND b.experiencia_profissional IS NOT NULL
             AND lower(b.experiencia_profissional) ILIKE '%'||v_kw||'%' THEN 22
        WHEN v_kw <> '' AND b.skills_txt IS NOT NULL
             AND lower(b.skills_txt) ILIKE '%'||v_kw||'%' THEN 20
        WHEN v_kw <> '' AND b.cursos_txt IS NOT NULL
             AND lower(b.cursos_txt) ILIKE '%'||v_kw||'%' THEN 18
        WHEN v_kw <> '' AND b.curso_desejado IS NOT NULL
             AND lower(b.curso_desejado) ILIKE '%'||v_kw||'%' THEN 14
        WHEN v_vaga.area IS NOT NULL AND b.area_atuacao_desejada IS NOT NULL
             AND lower(b.area_atuacao_desejada) ILIKE '%'||lower(v_vaga.area)||'%' THEN 16
        ELSE 4
      END AS pts_cbo,
      CASE
        WHEN public.normalizar_escolaridade(b.escolaridade) >= public.normalizar_escolaridade(v_vaga.nivel) THEN 20
        ELSE 8
      END AS pts_esc,
      LEAST(20, round((COALESCE(public.extrair_anos_experiencia(b.experiencia_profissional), 0)::numeric / 5) * 20)::int) AS pts_exp,
      CASE
        WHEN b.dist_km IS NULL THEN 10
        WHEN b.dist_km >= v_dist_max THEN 0
        ELSE GREATEST(0, round(20 * (1 - b.dist_km / v_dist_max))::int)
      END AS pts_dist
    FROM base b
  ),
  scores AS (
    SELECT p.*,
      (p.pts_cbo + p.pts_esc + p.pts_exp + p.pts_dist) AS score_obj_raw,
      jsonb_build_object('cbo', p.pts_cbo, 'escolaridade', p.pts_esc,
        'experiencia', p.pts_exp, 'distancia', p.pts_dist) AS partes_obj
    FROM pontos p
  ),
  com AS (
    SELECT s.candidato_id,
      CASE
        WHEN v_alvo IS NULL OR pr.candidato_id IS NULL THEN NULL
        ELSE GREATEST(0, 100 - round((
          abs(COALESCE(pr.score_d,50) - COALESCE(v_alvo.peso_d,3)*20) +
          abs(COALESCE(pr.score_i,50) - COALESCE(v_alvo.peso_i,3)*20) +
          abs(COALESCE(pr.score_s,50) - COALESCE(v_alvo.peso_s,3)*20) +
          abs(COALESCE(pr.score_c,50) - COALESCE(v_alvo.peso_c,3)*20)
        ) / 4)::int)
      END AS score_com,
      CASE
        WHEN pr.candidato_id IS NULL THEN NULL
        ELSE jsonb_build_object('D', pr.score_d, 'I', pr.score_i, 'S', pr.score_s, 'C', pr.score_c,
          'primario', pr.perfil_primario, 'secundario', pr.perfil_secundario)
      END AS perfil_json,
      (pr.candidato_id IS NOT NULL) AS tem_perfil
    FROM scores s LEFT JOIN perfil pr ON pr.candidato_id = s.candidato_id
  ),
  alertas AS (
    SELECT s.candidato_id,
      ARRAY_REMOVE(ARRAY[
        CASE WHEN s.dist_km IS NOT NULL AND s.dist_km > v_dist_max THEN 'distancia_acima_do_maximo' END,
        CASE WHEN v_vaga.vetores_match ? 'eliminatorios'
                  AND jsonb_array_length(v_vaga.vetores_match->'eliminatorios') > 0
                  AND NOT public.atende_eliminatorios(
                    v_vaga.vetores_match->'eliminatorios',
                    s.skills, s.cursos_tecnicos, s.curso_desejado, s.experiencia_profissional
                  ) THEN 'eliminatorio_nao_atendido' END
      ], NULL) AS lst
    FROM scores s
  )
  SELECT s.candidato_id, s.nome, s.telefone, s.cbo_codigo, s.cbo_titulo, s.escolaridade,
    s.dist_km AS distancia_km, s.score_obj_raw AS score_objetivo, s.partes_obj AS partes_objetivas,
    c.score_com AS score_comportamental,
    CASE WHEN c.score_com IS NULL THEN s.score_obj_raw
         ELSE round(s.score_obj_raw * v_peso_obj + c.score_com * v_peso_com)::int END AS score_consolidado,
    CASE WHEN array_length(a.lst, 1) > 0 THEN 'alerta'
         WHEN c.tem_perfil THEN 'completo'
         ELSE 'preliminar' END AS estado,
    COALESCE(a.lst, ARRAY[]::text[]) AS alertas,
    c.perfil_json AS perfil_candidato,
    (cv.id IS NOT NULL) AS ja_convidado,
    cv.status AS status_convite,
    c.tem_perfil
  FROM scores s
  LEFT JOIN com c ON c.candidato_id = s.candidato_id
  LEFT JOIN alertas a ON a.candidato_id = s.candidato_id
  LEFT JOIN public.convites_perfil cv ON cv.candidato_id = s.candidato_id AND cv.vaga_id = p_vaga_id
  ORDER BY
    CASE WHEN c.score_com IS NULL THEN s.score_obj_raw
         ELSE round(s.score_obj_raw * v_peso_obj + c.score_com * v_peso_com)::int END DESC,
    s.nome ASC;
END;
$function$;
