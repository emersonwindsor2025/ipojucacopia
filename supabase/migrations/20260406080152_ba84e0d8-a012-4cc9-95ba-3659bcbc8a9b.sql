
-- ═══════════════════════════════════════
-- TABELA: questionario_questoes
-- ═══════════════════════════════════════
CREATE TABLE public.questionario_questoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text UNIQUE NOT NULL,
  metodologia text NOT NULL,
  dimensao text NOT NULL,
  enunciado text NOT NULL,
  opcao_a text NOT NULL,
  opcao_b text NOT NULL,
  opcao_c text NOT NULL,
  opcao_d text,
  score_a jsonb NOT NULL,
  score_b jsonb NOT NULL,
  score_c jsonb NOT NULL,
  score_d jsonb,
  ordem integer NOT NULL,
  ativo boolean DEFAULT true
);

ALTER TABLE public.questionario_questoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view active questions"
  ON public.questionario_questoes FOR SELECT
  TO authenticated
  USING (ativo = true);

CREATE POLICY "Admin can manage questions"
  ON public.questionario_questoes FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ═══════════════════════════════════════
-- TABELA: avaliacoes_comportamentais
-- ═══════════════════════════════════════
CREATE TABLE public.avaliacoes_comportamentais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pendente',
  iniciado_em timestamptz,
  concluido_em timestamptz,
  consentimento_lgpd boolean DEFAULT false,
  consentimento_em timestamptz
);

ALTER TABLE public.avaliacoes_comportamentais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato can view own avaliacoes"
  ON public.avaliacoes_comportamentais FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = avaliacoes_comportamentais.candidato_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Candidato can insert own avaliacao"
  ON public.avaliacoes_comportamentais FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = avaliacoes_comportamentais.candidato_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Candidato can update own avaliacao"
  ON public.avaliacoes_comportamentais FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = avaliacoes_comportamentais.candidato_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Secretaria can view all avaliacoes"
  ON public.avaliacoes_comportamentais FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage avaliacoes"
  ON public.avaliacoes_comportamentais FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ═══════════════════════════════════════
-- TABELA: respostas_comportamentais
-- ═══════════════════════════════════════
CREATE TABLE public.respostas_comportamentais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  avaliacao_id uuid NOT NULL REFERENCES public.avaliacoes_comportamentais(id) ON DELETE CASCADE,
  questao_id uuid NOT NULL REFERENCES public.questionario_questoes(id),
  resposta_escolhida text NOT NULL,
  criado_em timestamptz DEFAULT now()
);

ALTER TABLE public.respostas_comportamentais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato can view own respostas"
  ON public.respostas_comportamentais FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.avaliacoes_comportamentais a
    JOIN public.candidatos c ON c.id = a.candidato_id
    WHERE a.id = respostas_comportamentais.avaliacao_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Candidato can insert own respostas"
  ON public.respostas_comportamentais FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.avaliacoes_comportamentais a
    JOIN public.candidatos c ON c.id = a.candidato_id
    WHERE a.id = respostas_comportamentais.avaliacao_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Secretaria can view all respostas"
  ON public.respostas_comportamentais FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage respostas"
  ON public.respostas_comportamentais FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ═══════════════════════════════════════
-- TABELA: perfis_comportamentais
-- ═══════════════════════════════════════
CREATE TABLE public.perfis_comportamentais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  avaliacao_id uuid NOT NULL REFERENCES public.avaliacoes_comportamentais(id) ON DELETE CASCADE,
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  score_d numeric DEFAULT 0,
  score_i numeric DEFAULT 0,
  score_s numeric DEFAULT 0,
  score_c numeric DEFAULT 0,
  perfil_primario text,
  perfil_secundario text,
  descricao_perfil text,
  bf_abertura numeric DEFAULT 0,
  bf_consciencia numeric DEFAULT 0,
  bf_extroversao numeric DEFAULT 0,
  bf_agradabilidade numeric DEFAULT 0,
  bf_neuroticismo numeric DEFAULT 0,
  risco_turnover text DEFAULT 'baixo',
  pontos_fortes text[],
  pontos_atencao text[],
  vagas_ideais text[],
  criado_em timestamptz DEFAULT now()
);

ALTER TABLE public.perfis_comportamentais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato can view own perfil"
  ON public.perfis_comportamentais FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = perfis_comportamentais.candidato_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Secretaria can view all perfis"
  ON public.perfis_comportamentais FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage perfis"
  ON public.perfis_comportamentais FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Empresa can view encaminhados perfis"
  ON public.perfis_comportamentais FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.candidaturas cand
    JOIN public.vagas v ON v.id = cand.vaga_id
    JOIN public.empresas e ON e.id = v.empresa_id
    WHERE cand.candidato_id = perfis_comportamentais.candidato_id
      AND cand.etapa IN ('encaminhado', 'entrevista', 'contratado')
      AND e.user_id = auth.uid()
  ));

-- ═══════════════════════════════════════
-- TABELA: perfil_comportamental_vaga
-- ═══════════════════════════════════════
CREATE TABLE public.perfil_comportamental_vaga (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vaga_id uuid NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  arquetipo text DEFAULT 'executor',
  peso_d integer DEFAULT 3,
  peso_i integer DEFAULT 3,
  peso_s integer DEFAULT 3,
  peso_c integer DEFAULT 3,
  peso_abertura integer DEFAULT 3,
  peso_consciencia integer DEFAULT 3,
  peso_extroversao integer DEFAULT 3,
  peso_agradabilidade integer DEFAULT 3,
  peso_neuroticismo integer DEFAULT 3,
  resp_trabalho_equipe text,
  resp_ritmo text,
  resp_lideranca boolean DEFAULT false,
  resp_imprevistos text,
  resp_publico_externo boolean DEFAULT false,
  resp_atencao_detalhe text,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(vaga_id)
);

ALTER TABLE public.perfil_comportamental_vaga ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view perfil vaga"
  ON public.perfil_comportamental_vaga FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Empresa can insert own perfil vaga"
  ON public.perfil_comportamental_vaga FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.vagas v
    JOIN public.empresas e ON e.id = v.empresa_id
    WHERE v.id = perfil_comportamental_vaga.vaga_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Empresa can update own perfil vaga"
  ON public.perfil_comportamental_vaga FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.vagas v
    JOIN public.empresas e ON e.id = v.empresa_id
    WHERE v.id = perfil_comportamental_vaga.vaga_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Secretaria can manage perfil vaga"
  ON public.perfil_comportamental_vaga FOR ALL
  USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage perfil vaga"
  ON public.perfil_comportamental_vaga FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ═══════════════════════════════════════
-- TABELA: scores_candidatura_comportamental
-- ═══════════════════════════════════════
CREATE TABLE public.scores_candidatura_comportamental (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidatura_id uuid NOT NULL REFERENCES public.candidaturas(id) ON DELETE CASCADE,
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  vaga_id uuid NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  score_comportamental numeric DEFAULT 0,
  score_fit_disc numeric DEFAULT 0,
  score_fit_big5 numeric DEFAULT 0,
  risco_turnover text,
  perguntas_entrevista text[],
  justificativa text,
  recomendacao boolean,
  calculado_em timestamptz DEFAULT now()
);

ALTER TABLE public.scores_candidatura_comportamental ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato can view own scores"
  ON public.scores_candidatura_comportamental FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = scores_candidatura_comportamental.candidato_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "Secretaria can view all scores"
  ON public.scores_candidatura_comportamental FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));

CREATE POLICY "Admin can manage scores"
  ON public.scores_candidatura_comportamental FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Empresa can view own vaga scores"
  ON public.scores_candidatura_comportamental FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.vagas v
    JOIN public.empresas e ON e.id = v.empresa_id
    WHERE v.id = scores_candidatura_comportamental.vaga_id AND e.user_id = auth.uid()
  ));

-- ═══════════════════════════════════════
-- FUNÇÃO: calcular_perfil_comportamental
-- ═══════════════════════════════════════
CREATE OR REPLACE FUNCTION public.calcular_perfil_comportamental(p_avaliacao_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_candidato_id uuid;
  v_soma_d numeric := 0;
  v_soma_i numeric := 0;
  v_soma_s numeric := 0;
  v_soma_c numeric := 0;
  v_soma_abertura numeric := 0;
  v_soma_consciencia numeric := 0;
  v_soma_extroversao numeric := 0;
  v_soma_agradabilidade numeric := 0;
  v_soma_neuroticismo numeric := 0;
  v_score_d numeric;
  v_score_i numeric;
  v_score_s numeric;
  v_score_c numeric;
  v_bf_abertura numeric;
  v_bf_consciencia numeric;
  v_bf_extroversao numeric;
  v_bf_agradabilidade numeric;
  v_bf_neuroticismo numeric;
  v_perfil_primario text;
  v_perfil_secundario text;
  v_max_score numeric;
  v_second_score numeric;
  v_risco text;
  v_vagas text[];
  v_perfil_id uuid;
  r record;
BEGIN
  SELECT candidato_id INTO v_candidato_id
  FROM avaliacoes_comportamentais WHERE id = p_avaliacao_id;

  -- Sum DISC scores
  FOR r IN
    SELECT q.metodologia, rc.resposta_escolhida,
           q.score_a, q.score_b, q.score_c, q.score_d
    FROM respostas_comportamentais rc
    JOIN questionario_questoes q ON q.id = rc.questao_id
    WHERE rc.avaliacao_id = p_avaliacao_id AND q.metodologia = 'DISC'
  LOOP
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

  -- Normalize DISC to 0-100 (max per dimension = 7 questions × 3 points = 21)
  v_score_d := ROUND(LEAST((v_soma_d / 21.0) * 100, 100), 1);
  v_score_i := ROUND(LEAST((v_soma_i / 21.0) * 100, 100), 1);
  v_score_s := ROUND(LEAST((v_soma_s / 21.0) * 100, 100), 1);
  v_score_c := ROUND(LEAST((v_soma_c / 21.0) * 100, 100), 1);

  -- Determine primary profile
  v_max_score := GREATEST(v_score_d, v_score_i, v_score_s, v_score_c);
  v_perfil_primario := CASE
    WHEN v_score_d = v_max_score THEN 'executor'
    WHEN v_score_i = v_max_score THEN 'comunicador'
    WHEN v_score_s = v_max_score THEN 'planejador'
    ELSE 'analista'
  END;

  -- Determine secondary profile
  v_second_score := CASE v_perfil_primario
    WHEN 'executor' THEN GREATEST(v_score_i, v_score_s, v_score_c)
    WHEN 'comunicador' THEN GREATEST(v_score_d, v_score_s, v_score_c)
    WHEN 'planejador' THEN GREATEST(v_score_d, v_score_i, v_score_c)
    ELSE GREATEST(v_score_d, v_score_i, v_score_s)
  END;
  v_perfil_secundario := CASE
    WHEN v_perfil_primario != 'executor' AND v_score_d = v_second_score THEN 'executor'
    WHEN v_perfil_primario != 'comunicador' AND v_score_i = v_second_score THEN 'comunicador'
    WHEN v_perfil_primario != 'planejador' AND v_score_s = v_second_score THEN 'planejador'
    ELSE 'analista'
  END;

  -- Sum Big Five scores
  FOR r IN
    SELECT q.dimensao, rc.resposta_escolhida,
           q.score_a, q.score_b, q.score_c, q.score_d
    FROM respostas_comportamentais rc
    JOIN questionario_questoes q ON q.id = rc.questao_id
    WHERE rc.avaliacao_id = p_avaliacao_id AND q.metodologia = 'BIG5'
  LOOP
    DECLARE v_val numeric;
    BEGIN
      IF r.resposta_escolhida = 'A' THEN
        v_val := COALESCE((r.score_a->>r.dimensao)::numeric, 0);
      ELSIF r.resposta_escolhida = 'B' THEN
        v_val := COALESCE((r.score_b->>r.dimensao)::numeric, 0);
      ELSIF r.resposta_escolhida = 'C' THEN
        v_val := COALESCE((r.score_c->>r.dimensao)::numeric, 0);
      ELSE
        v_val := COALESCE((r.score_d->>r.dimensao)::numeric, 0);
      END IF;

      CASE r.dimensao
        WHEN 'abertura' THEN v_soma_abertura := v_soma_abertura + v_val;
        WHEN 'consciencia' THEN v_soma_consciencia := v_soma_consciencia + v_val;
        WHEN 'extroversao' THEN v_soma_extroversao := v_soma_extroversao + v_val;
        WHEN 'agradabilidade' THEN v_soma_agradabilidade := v_soma_agradabilidade + v_val;
        WHEN 'neuroticismo' THEN v_soma_neuroticismo := v_soma_neuroticismo + v_val;
      END CASE;
    END;
  END LOOP;

  -- Normalize Big Five to 0-100 (max per dimension = 8 questions × 5 points = 40)
  v_bf_abertura := ROUND(LEAST((v_soma_abertura / 40.0) * 100, 100), 1);
  v_bf_consciencia := ROUND(LEAST((v_soma_consciencia / 40.0) * 100, 100), 1);
  v_bf_extroversao := ROUND(LEAST((v_soma_extroversao / 40.0) * 100, 100), 1);
  v_bf_agradabilidade := ROUND(LEAST((v_soma_agradabilidade / 40.0) * 100, 100), 1);
  v_bf_neuroticismo := ROUND(LEAST((v_soma_neuroticismo / 40.0) * 100, 100), 1);

  -- Turnover risk
  IF v_bf_neuroticismo > 70 AND v_score_s < 40 THEN
    v_risco := 'alto';
  ELSIF v_bf_neuroticismo > 55 OR v_score_s < 50 THEN
    v_risco := 'medio';
  ELSE
    v_risco := 'baixo';
  END IF;

  -- Ideal job areas
  v_vagas := CASE v_perfil_primario
    WHEN 'executor' THEN ARRAY['supervisor', 'encarregado', 'operador sênior', 'empreendedor']
    WHEN 'comunicador' THEN ARRAY['atendimento', 'vendas', 'recepção', 'hotelaria', 'educação']
    WHEN 'planejador' THEN ARRAY['operador industrial', 'logística', 'administrativo', 'suporte']
    ELSE ARRAY['técnico', 'qualidade', 'TI', 'caldeiraria', 'financeiro']
  END;

  -- Delete existing profile for this evaluation
  DELETE FROM perfis_comportamentais WHERE avaliacao_id = p_avaliacao_id;

  -- Insert new profile
  INSERT INTO perfis_comportamentais (
    avaliacao_id, candidato_id,
    score_d, score_i, score_s, score_c,
    perfil_primario, perfil_secundario,
    bf_abertura, bf_consciencia, bf_extroversao, bf_agradabilidade, bf_neuroticismo,
    risco_turnover, vagas_ideais
  ) VALUES (
    p_avaliacao_id, v_candidato_id,
    v_score_d, v_score_i, v_score_s, v_score_c,
    v_perfil_primario, v_perfil_secundario,
    v_bf_abertura, v_bf_consciencia, v_bf_extroversao, v_bf_agradabilidade, v_bf_neuroticismo,
    v_risco, v_vagas
  ) RETURNING id INTO v_perfil_id;

  -- Mark evaluation as completed
  UPDATE avaliacoes_comportamentais
  SET status = 'concluida', concluido_em = now()
  WHERE id = p_avaliacao_id;

  RETURN v_perfil_id;
END;
$$;
