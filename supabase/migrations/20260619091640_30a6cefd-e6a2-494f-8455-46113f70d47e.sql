
-- =========================================================
-- 1) triagem_config — pesos globais ajustáveis
-- =========================================================
CREATE TABLE public.triagem_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peso_objetivo numeric NOT NULL DEFAULT 0.7 CHECK (peso_objetivo BETWEEN 0 AND 1),
  peso_comportamental numeric NOT NULL DEFAULT 0.3 CHECK (peso_comportamental BETWEEN 0 AND 1),
  distancia_max_km integer NOT NULL DEFAULT 35 CHECK (distancia_max_km > 0),
  atualizado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pesos_somam_um CHECK (abs((peso_objetivo + peso_comportamental) - 1) < 0.0001)
);

GRANT SELECT, INSERT, UPDATE ON public.triagem_config TO authenticated;
GRANT ALL ON public.triagem_config TO service_role;

ALTER TABLE public.triagem_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e Admin leem triagem_config"
  ON public.triagem_config FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Secretaria e Admin atualizam triagem_config"
  ON public.triagem_config FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin insere triagem_config"
  ON public.triagem_config FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.triagem_config (peso_objetivo, peso_comportamental, distancia_max_km)
VALUES (0.7, 0.3, 35);

-- =========================================================
-- 2) convites_perfil — rastreio dos convites de perfil
-- =========================================================
CREATE TABLE public.convites_perfil (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  vaga_id uuid NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'sugerido'
    CHECK (status IN ('sugerido','confirmado','enviado','respondido','expirado')),
  canal text NOT NULL DEFAULT 'whatsapp',
  mensagem_preview text,
  erro_envio text,
  sugerido_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sugerido_em timestamptz NOT NULL DEFAULT now(),
  confirmado_em timestamptz,
  enviado_em timestamptz,
  respondido_em timestamptz,
  UNIQUE (candidato_id, vaga_id)
);

CREATE INDEX idx_convites_perfil_vaga ON public.convites_perfil(vaga_id);
CREATE INDEX idx_convites_perfil_candidato ON public.convites_perfil(candidato_id);
CREATE INDEX idx_convites_perfil_status ON public.convites_perfil(status);

GRANT SELECT, INSERT, UPDATE ON public.convites_perfil TO authenticated;
GRANT ALL ON public.convites_perfil TO service_role;

ALTER TABLE public.convites_perfil ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria e Admin leem convites"
  ON public.convites_perfil FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Secretaria e Admin inserem convites"
  ON public.convites_perfil FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Secretaria e Admin atualizam convites"
  ON public.convites_perfil FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'secretaria') OR public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- 3) RPC triagem_vaga — calcula ranking server-side
-- =========================================================
CREATE OR REPLACE FUNCTION public.triagem_vaga(p_vaga_id uuid)
RETURNS TABLE (
  candidato_id uuid,
  nome text,
  telefone text,
  cbo_codigo text,
  cbo_titulo text,
  escolaridade text,
  distancia_km numeric,
  score_objetivo integer,
  partes_objetivas jsonb,
  score_comportamental integer,
  score_consolidado integer,
  estado text,
  alertas text[],
  perfil_candidato jsonb,
  ja_convidado boolean,
  status_convite text,
  tem_perfil boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vaga RECORD;
  v_alvo RECORD;
  v_cfg RECORD;
  v_peso_obj numeric;
  v_peso_com numeric;
  v_dist_max integer;
  v_pesos_vaga jsonb;
BEGIN
  -- Autorização: só Secretaria/Admin
  IF NOT (public.has_role(auth.uid(),'secretaria') OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT * INTO v_vaga FROM public.vagas WHERE id = p_vaga_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'vaga não encontrada';
  END IF;

  SELECT * INTO v_alvo FROM public.perfil_comportamental_vaga WHERE vaga_id = p_vaga_id LIMIT 1;

  SELECT * INTO v_cfg FROM public.triagem_config ORDER BY atualizado_em DESC LIMIT 1;
  v_peso_obj := COALESCE(v_cfg.peso_objetivo, 0.7);
  v_peso_com := COALESCE(v_cfg.peso_comportamental, 0.3);
  v_dist_max := COALESCE(v_cfg.distancia_max_km, 35);

  -- Se a vaga tem pesos_match definidos, prevalecem
  v_pesos_vaga := v_vaga.pesos_match;
  IF v_pesos_vaga IS NOT NULL
     AND (v_pesos_vaga ? 'tecnico')
     AND (v_pesos_vaga ? 'comportamental') THEN
    DECLARE
      v_t numeric := COALESCE((v_pesos_vaga->>'tecnico')::numeric, 0);
      v_c numeric := COALESCE((v_pesos_vaga->>'comportamental')::numeric, 0);
      v_terr numeric := COALESCE((v_pesos_vaga->>'territorial')::numeric, 0);
      v_obj numeric;
      v_soma numeric;
    BEGIN
      v_obj := v_t + v_terr;
      v_soma := v_obj + v_c;
      IF v_soma > 0 THEN
        v_peso_obj := v_obj / v_soma;
        v_peso_com := v_c / v_soma;
      END IF;
    END;
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT
      c.id AS candidato_id,
      c.nome_completo AS nome,
      c.telefone,
      c.cbo_codigo,
      c.cbo_titulo,
      c.escolaridade,
      c.latitude, c.longitude,
      c.skills,
      c.experiencia_profissional,
      c.cursos_tecnicos,
      c.curso_desejado,
      -- distância em km via Haversine (PostGIS earth_distance evitado p/ não exigir extensão)
      CASE
        WHEN c.latitude IS NULL OR c.longitude IS NULL
          OR v_vaga.latitude IS NULL OR v_vaga.longitude IS NULL THEN NULL
        ELSE round((
          6371 * 2 * asin(sqrt(
            power(sin(radians((c.latitude - v_vaga.latitude)/2)), 2) +
            cos(radians(v_vaga.latitude)) * cos(radians(c.latitude)) *
            power(sin(radians((c.longitude - v_vaga.longitude)/2)), 2)
          ))
        )::numeric, 2)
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
    SELECT
      b.*,
      -- CBO match
      CASE
        WHEN v_vaga.cbo_codigo IS NULL OR b.cbo_codigo IS NULL THEN 8
        WHEN b.cbo_codigo = v_vaga.cbo_codigo THEN 40
        WHEN left(b.cbo_codigo,4) = left(v_vaga.cbo_codigo,4) THEN 28
        ELSE 8
      END AS pts_cbo,
      -- Escolaridade (escala simples)
      CASE
        WHEN public.normalizar_escolaridade(b.escolaridade) >= public.normalizar_escolaridade(v_vaga.nivel) THEN 20
        ELSE 8
      END AS pts_esc,
      -- Experiência: extrair anos do texto, se possível
      LEAST(20, round(
        (COALESCE(public.extrair_anos_experiencia(b.experiencia_profissional), 0)::numeric / 5) * 20
      )::int) AS pts_exp,
      -- Distância
      CASE
        WHEN b.dist_km IS NULL THEN 10
        WHEN b.dist_km >= v_dist_max THEN 0
        ELSE GREATEST(0, round(20 * (1 - b.dist_km / v_dist_max))::int)
      END AS pts_dist
    FROM base b
  ),
  scores AS (
    SELECT
      p.*,
      (p.pts_cbo + p.pts_esc + p.pts_exp + p.pts_dist) AS score_obj_raw,
      jsonb_build_object(
        'cbo', p.pts_cbo,
        'escolaridade', p.pts_esc,
        'experiencia', p.pts_exp,
        'distancia', p.pts_dist
      ) AS partes_obj
    FROM pontos p
  ),
  com AS (
    SELECT
      s.candidato_id,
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
        ELSE jsonb_build_object(
          'D', pr.score_d, 'I', pr.score_i, 'S', pr.score_s, 'C', pr.score_c,
          'primario', pr.perfil_primario, 'secundario', pr.perfil_secundario
        )
      END AS perfil_json,
      (pr.candidato_id IS NOT NULL) AS tem_perfil
    FROM scores s
    LEFT JOIN perfil pr ON pr.candidato_id = s.candidato_id
  ),
  alertas AS (
    SELECT
      s.candidato_id,
      ARRAY_REMOVE(ARRAY[
        CASE WHEN s.dist_km IS NOT NULL AND s.dist_km > v_dist_max
             THEN 'distancia_acima_do_maximo' END,
        CASE WHEN v_vaga.vetores_match ? 'eliminatorios'
                  AND jsonb_array_length(v_vaga.vetores_match->'eliminatorios') > 0
                  AND NOT public.atende_eliminatorios(
                    v_vaga.vetores_match->'eliminatorios',
                    s.skills, s.cursos_tecnicos, s.curso_desejado, s.experiencia_profissional
                  )
             THEN 'eliminatorio_nao_atendido' END
      ], NULL) AS lst
    FROM scores s
  )
  SELECT
    s.candidato_id,
    s.nome,
    s.telefone,
    s.cbo_codigo,
    s.cbo_titulo,
    s.escolaridade,
    s.dist_km AS distancia_km,
    s.score_obj_raw AS score_objetivo,
    s.partes_obj AS partes_objetivas,
    c.score_com AS score_comportamental,
    CASE
      WHEN c.score_com IS NULL THEN s.score_obj_raw
      ELSE round(s.score_obj_raw * v_peso_obj + c.score_com * v_peso_com)::int
    END AS score_consolidado,
    CASE
      WHEN array_length(a.lst, 1) > 0 THEN 'alerta'
      WHEN c.tem_perfil THEN 'completo'
      ELSE 'preliminar'
    END AS estado,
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
    CASE
      WHEN c.score_com IS NULL THEN s.score_obj_raw
      ELSE round(s.score_obj_raw * v_peso_obj + c.score_com * v_peso_com)::int
    END DESC;
END;
$$;

-- Helper: normalizar escolaridade em escala numérica
CREATE OR REPLACE FUNCTION public.normalizar_escolaridade(p text)
RETURNS integer
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE lower(trim(coalesce(p,'')))
    WHEN 'fundamental incompleto' THEN 1
    WHEN 'fundamental completo' THEN 2
    WHEN 'médio incompleto' THEN 3
    WHEN 'medio incompleto' THEN 3
    WHEN 'médio completo' THEN 4
    WHEN 'medio completo' THEN 4
    WHEN 'técnico' THEN 5
    WHEN 'tecnico' THEN 5
    WHEN 'superior incompleto' THEN 6
    WHEN 'superior completo' THEN 7
    WHEN 'pós-graduação' THEN 8
    WHEN 'pos-graduacao' THEN 8
    WHEN 'pós-graduacao' THEN 8
    ELSE 0
  END;
$$;

-- Helper: tenta extrair anos de experiência de texto livre
CREATE OR REPLACE FUNCTION public.extrair_anos_experiencia(p text)
RETURNS integer
LANGUAGE plpgsql IMMUTABLE
SET search_path = public
AS $$
DECLARE
  m text;
BEGIN
  IF p IS NULL OR p = '' THEN RETURN 0; END IF;
  m := substring(lower(p) FROM '([0-9]+)\s*(ano|anos)');
  IF m IS NULL THEN RETURN 0; END IF;
  RETURN COALESCE(m::int, 0);
END;
$$;

-- Helper: checa se candidato atende lista de eliminatórios
CREATE OR REPLACE FUNCTION public.atende_eliminatorios(
  p_elim jsonb,
  p_skills text[],
  p_cursos_tec text,
  p_curso_desejado text,
  p_experiencia text
)
RETURNS boolean
LANGUAGE plpgsql IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_blob text;
  v_item text;
BEGIN
  IF p_elim IS NULL OR jsonb_array_length(p_elim) = 0 THEN RETURN TRUE; END IF;
  v_blob := lower(
    coalesce(array_to_string(p_skills, ' | '), '') || ' | ' ||
    coalesce(p_cursos_tec,'') || ' | ' ||
    coalesce(p_curso_desejado,'') || ' | ' ||
    coalesce(p_experiencia,'')
  );
  FOR v_item IN SELECT jsonb_array_elements_text(p_elim) LOOP
    IF position(lower(v_item) IN v_blob) = 0 THEN
      RETURN FALSE;
    END IF;
  END LOOP;
  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.triagem_vaga(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.normalizar_escolaridade(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extrair_anos_experiencia(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.atende_eliminatorios(jsonb, text[], text, text, text) TO authenticated;
