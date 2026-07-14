
-- Função utilitária de timestamp (caso não exista)
CREATE OR REPLACE FUNCTION public.ead_set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.atualizado_em = now(); RETURN NEW; END; $$;

-- ========== CATÁLOGO DE CURSOS ==========
CREATE TABLE public.ead_cursos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  area_id uuid REFERENCES public.areas_atuacao(id) ON DELETE SET NULL,
  nivel text NOT NULL DEFAULT 'basico' CHECK (nivel IN ('basico','intermediario','avancado')),
  carga_horaria_min int DEFAULT 0,
  capa_url text,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','publicado','arquivado')),
  destaque boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  nota_minima_aprovacao int DEFAULT 70,
  criado_por uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ead_cursos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage ead_cursos" ON public.ead_cursos FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage ead_cursos" ON public.ead_cursos FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view publicados" ON public.ead_cursos FOR SELECT USING (status = 'publicado');
CREATE TRIGGER trg_ead_cursos_upd BEFORE UPDATE ON public.ead_cursos FOR EACH ROW EXECUTE FUNCTION public.ead_set_updated_at();

-- ========== MÓDULOS ==========
CREATE TABLE public.ead_modulos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id uuid NOT NULL REFERENCES public.ead_cursos(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  ordem int NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ead_modulos_curso ON public.ead_modulos(curso_id, ordem);
ALTER TABLE public.ead_modulos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage modulos" ON public.ead_modulos FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage modulos" ON public.ead_modulos FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view modulos publicados" ON public.ead_modulos FOR SELECT
USING (EXISTS (SELECT 1 FROM ead_cursos c WHERE c.id = curso_id AND c.status='publicado'));

-- ========== AULAS ==========
CREATE TABLE public.ead_aulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  modulo_id uuid NOT NULL REFERENCES public.ead_modulos(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('video_url','video_upload','texto','quiz')),
  conteudo_md text,
  video_url text,
  storage_path text,
  duracao_min int DEFAULT 0,
  xp int NOT NULL DEFAULT 10,
  ordem int NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ead_aulas_modulo ON public.ead_aulas(modulo_id, ordem);
ALTER TABLE public.ead_aulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage aulas" ON public.ead_aulas FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage aulas" ON public.ead_aulas FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view aulas publicadas" ON public.ead_aulas FOR SELECT
USING (EXISTS (SELECT 1 FROM ead_modulos m JOIN ead_cursos c ON c.id=m.curso_id WHERE m.id = modulo_id AND c.status='publicado'));

-- ========== QUIZ ==========
CREATE TABLE public.ead_quiz_questoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aula_id uuid NOT NULL REFERENCES public.ead_aulas(id) ON DELETE CASCADE,
  enunciado text NOT NULL,
  ordem int NOT NULL DEFAULT 0
);
ALTER TABLE public.ead_quiz_questoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage questoes" ON public.ead_quiz_questoes FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage questoes" ON public.ead_quiz_questoes FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view questoes" ON public.ead_quiz_questoes FOR SELECT
USING (EXISTS (SELECT 1 FROM ead_aulas a JOIN ead_modulos m ON m.id=a.modulo_id JOIN ead_cursos c ON c.id=m.curso_id WHERE a.id = aula_id AND c.status='publicado'));

CREATE TABLE public.ead_quiz_opcoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  questao_id uuid NOT NULL REFERENCES public.ead_quiz_questoes(id) ON DELETE CASCADE,
  texto text NOT NULL,
  correta boolean NOT NULL DEFAULT false,
  ordem int NOT NULL DEFAULT 0
);
ALTER TABLE public.ead_quiz_opcoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage opcoes" ON public.ead_quiz_opcoes FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage opcoes" ON public.ead_quiz_opcoes FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view opcoes" ON public.ead_quiz_opcoes FOR SELECT
USING (EXISTS (SELECT 1 FROM ead_quiz_questoes q JOIN ead_aulas a ON a.id=q.aula_id JOIN ead_modulos m ON m.id=a.modulo_id JOIN ead_cursos c ON c.id=m.curso_id WHERE q.id = questao_id AND c.status='publicado'));

CREATE OR REPLACE VIEW public.vw_ead_quiz_opcoes_aluno WITH (security_invoker = true) AS
SELECT id, questao_id, texto, ordem FROM public.ead_quiz_opcoes;
GRANT SELECT ON public.vw_ead_quiz_opcoes_aluno TO authenticated;

-- ========== MATRÍCULAS ==========
CREATE TABLE public.ead_matriculas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  curso_id uuid NOT NULL REFERENCES public.ead_cursos(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento','concluido','desistente')),
  progresso_pct numeric NOT NULL DEFAULT 0,
  nota_final numeric,
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  concluido_em timestamptz,
  UNIQUE(candidato_id, curso_id)
);
CREATE INDEX idx_matriculas_candidato ON public.ead_matriculas(candidato_id);
ALTER TABLE public.ead_matriculas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage matriculas" ON public.ead_matriculas FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view matriculas" ON public.ead_matriculas FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view own matriculas" ON public.ead_matriculas FOR SELECT
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));
CREATE POLICY "Candidato insert own matricula" ON public.ead_matriculas FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));
CREATE POLICY "Candidato update own matricula" ON public.ead_matriculas FOR UPDATE
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));

-- ========== PROGRESSO POR AULA ==========
CREATE TABLE public.ead_progresso_aulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matricula_id uuid NOT NULL REFERENCES public.ead_matriculas(id) ON DELETE CASCADE,
  aula_id uuid NOT NULL REFERENCES public.ead_aulas(id) ON DELETE CASCADE,
  concluida boolean NOT NULL DEFAULT false,
  concluida_em timestamptz,
  tempo_assistido_seg int DEFAULT 0,
  nota_quiz numeric,
  UNIQUE(matricula_id, aula_id)
);
CREATE INDEX idx_progresso_matricula ON public.ead_progresso_aulas(matricula_id);
ALTER TABLE public.ead_progresso_aulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage progresso" ON public.ead_progresso_aulas FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view progresso" ON public.ead_progresso_aulas FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato manage own progresso" ON public.ead_progresso_aulas FOR ALL
USING (EXISTS (SELECT 1 FROM ead_matriculas m JOIN candidatos c ON c.id=m.candidato_id WHERE m.id=matricula_id AND c.user_id=auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM ead_matriculas m JOIN candidatos c ON c.id=m.candidato_id WHERE m.id=matricula_id AND c.user_id=auth.uid()));

-- ========== GAMIFICAÇÃO ==========
CREATE TABLE public.ead_conquistas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text UNIQUE NOT NULL,
  nome text NOT NULL,
  descricao text,
  icone text DEFAULT 'award',
  criterio jsonb NOT NULL DEFAULT '{}',
  xp_bonus int NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ead_conquistas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage conquistas" ON public.ead_conquistas FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria manage conquistas" ON public.ead_conquistas FOR ALL USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Authenticated read conquistas" ON public.ead_conquistas FOR SELECT TO authenticated USING (true);

CREATE TABLE public.ead_conquistas_candidato (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  conquista_id uuid NOT NULL REFERENCES public.ead_conquistas(id) ON DELETE CASCADE,
  conquistada_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE(candidato_id, conquista_id)
);
ALTER TABLE public.ead_conquistas_candidato ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage badges ganhas" ON public.ead_conquistas_candidato FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view badges ganhas" ON public.ead_conquistas_candidato FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view own badges" ON public.ead_conquistas_candidato FOR SELECT
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));

CREATE TABLE public.ead_xp_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  ref_id uuid,
  xp int NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_xp_candidato ON public.ead_xp_eventos(candidato_id);
ALTER TABLE public.ead_xp_eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage xp" ON public.ead_xp_eventos FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view xp" ON public.ead_xp_eventos FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view own xp" ON public.ead_xp_eventos FOR SELECT
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));

-- ========== CERTIFICADOS ==========
CREATE TABLE public.ead_certificados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matricula_id uuid NOT NULL UNIQUE REFERENCES public.ead_matriculas(id) ON DELETE CASCADE,
  codigo text UNIQUE NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  pdf_url text,
  emitido_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ead_certificados ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage certificados" ON public.ead_certificados FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view certificados" ON public.ead_certificados FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato view own certificados" ON public.ead_certificados FOR SELECT
USING (EXISTS (SELECT 1 FROM ead_matriculas m JOIN candidatos c ON c.id=m.candidato_id WHERE m.id=matricula_id AND c.user_id=auth.uid()));
CREATE POLICY "Public validate by codigo" ON public.ead_certificados FOR SELECT USING (true);

-- ========== RANKING OPT-IN ==========
CREATE TABLE public.ead_ranking_optin (
  candidato_id uuid PRIMARY KEY REFERENCES public.candidatos(id) ON DELETE CASCADE,
  optin boolean NOT NULL DEFAULT false,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ead_ranking_optin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage optin" ON public.ead_ranking_optin FOR ALL USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Secretaria view optin" ON public.ead_ranking_optin FOR SELECT USING (has_role(auth.uid(),'secretaria'));
CREATE POLICY "Candidato manage own optin" ON public.ead_ranking_optin FOR ALL
USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM candidatos c WHERE c.id=candidato_id AND c.user_id=auth.uid()));

CREATE OR REPLACE VIEW public.vw_ead_ranking WITH (security_invoker = true) AS
SELECT c.id AS candidato_id, c.como_chamar AS nome, c.avatar_url,
  COALESCE(SUM(x.xp),0)::int AS xp_total,
  COUNT(DISTINCT m.id) FILTER (WHERE m.status='concluido') AS cursos_concluidos
FROM public.candidatos c
JOIN public.ead_ranking_optin o ON o.candidato_id = c.id AND o.optin = true
LEFT JOIN public.ead_xp_eventos x ON x.candidato_id = c.id
LEFT JOIN public.ead_matriculas m ON m.candidato_id = c.id
GROUP BY c.id, c.como_chamar, c.avatar_url
ORDER BY xp_total DESC;
GRANT SELECT ON public.vw_ead_ranking TO authenticated;

-- ========== FUNÇÕES ==========
CREATE OR REPLACE FUNCTION public.ead_nivel(xp int)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN xp>=5000 THEN 'Platina' WHEN xp>=2000 THEN 'Ouro' WHEN xp>=500 THEN 'Prata' ELSE 'Bronze' END;
$$;

CREATE OR REPLACE FUNCTION public.ead_recalc_matricula(_matricula uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total int; feitas int; pct numeric; v_curso uuid;
BEGIN
  SELECT curso_id INTO v_curso FROM ead_matriculas WHERE id=_matricula;
  SELECT COUNT(*) INTO total FROM ead_aulas a JOIN ead_modulos m ON m.id=a.modulo_id WHERE m.curso_id=v_curso;
  SELECT COUNT(*) INTO feitas FROM ead_progresso_aulas WHERE matricula_id=_matricula AND concluida=true;
  pct := CASE WHEN total=0 THEN 0 ELSE (feitas::numeric/total)*100 END;
  UPDATE ead_matriculas
    SET progresso_pct = pct,
        status = CASE WHEN pct >= 100 THEN 'concluido' ELSE status END,
        concluido_em = CASE WHEN pct >= 100 AND concluido_em IS NULL THEN now() ELSE concluido_em END
  WHERE id=_matricula;
  IF pct >= 100 THEN
    INSERT INTO ead_certificados(matricula_id) VALUES (_matricula) ON CONFLICT DO NOTHING;
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.ead_check_conquistas(_candidato uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE conq record; tipo text; meta int; valor int; xp_total int;
BEGIN
  SELECT COALESCE(SUM(xp),0)::int INTO xp_total FROM ead_xp_eventos WHERE candidato_id=_candidato;
  FOR conq IN SELECT * FROM ead_conquistas LOOP
    tipo := conq.criterio->>'tipo';
    meta := COALESCE((conq.criterio->>'meta')::int, 1);
    valor := 0;
    IF tipo = 'cursos_concluidos' THEN
      SELECT COUNT(*) INTO valor FROM ead_matriculas WHERE candidato_id=_candidato AND status='concluido';
    ELSIF tipo = 'aulas_concluidas' THEN
      SELECT COUNT(*) INTO valor FROM ead_progresso_aulas p JOIN ead_matriculas m ON m.id=p.matricula_id
        WHERE m.candidato_id=_candidato AND p.concluida=true;
    ELSIF tipo = 'xp_total' THEN
      valor := xp_total;
    END IF;
    IF valor >= meta THEN
      INSERT INTO ead_conquistas_candidato(candidato_id, conquista_id)
      VALUES (_candidato, conq.id) ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END; $$;

CREATE OR REPLACE FUNCTION public.ead_after_progresso()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_xp int; v_cand uuid;
BEGIN
  IF NEW.concluida = true AND (TG_OP='INSERT' OR OLD.concluida = false) THEN
    SELECT a.xp, m.candidato_id INTO v_xp, v_cand
      FROM ead_aulas a, ead_matriculas m
      WHERE a.id=NEW.aula_id AND m.id=NEW.matricula_id;
    INSERT INTO ead_xp_eventos(candidato_id, tipo, ref_id, xp)
      VALUES (v_cand, 'aula_concluida', NEW.aula_id, COALESCE(v_xp,10));
    IF NEW.concluida_em IS NULL THEN NEW.concluida_em := now(); END IF;
    PERFORM ead_recalc_matricula(NEW.matricula_id);
    PERFORM ead_check_conquistas(v_cand);
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_ead_after_progresso
AFTER INSERT OR UPDATE ON public.ead_progresso_aulas
FOR EACH ROW EXECUTE FUNCTION public.ead_after_progresso();

-- ========== STORAGE BUCKETS ==========
INSERT INTO storage.buckets(id,name,public) VALUES
  ('ead-capas','ead-capas',true),
  ('ead-videos','ead-videos',false),
  ('ead-certificados','ead-certificados',false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "ead-capas read" ON storage.objects FOR SELECT USING (bucket_id='ead-capas');
CREATE POLICY "ead-capas write secretaria" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id='ead-capas' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));
CREATE POLICY "ead-capas update secretaria" ON storage.objects FOR UPDATE
  USING (bucket_id='ead-capas' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));
CREATE POLICY "ead-capas delete secretaria" ON storage.objects FOR DELETE
  USING (bucket_id='ead-capas' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));

CREATE POLICY "ead-videos read auth" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='ead-videos');
CREATE POLICY "ead-videos write secretaria" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id='ead-videos' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));
CREATE POLICY "ead-videos update secretaria" ON storage.objects FOR UPDATE
  USING (bucket_id='ead-videos' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));
CREATE POLICY "ead-videos delete secretaria" ON storage.objects FOR DELETE
  USING (bucket_id='ead-videos' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));

CREATE POLICY "ead-cert read secretaria" ON storage.objects FOR SELECT
  USING (bucket_id='ead-certificados' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));
CREATE POLICY "ead-cert write secretaria" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id='ead-certificados' AND (has_role(auth.uid(),'secretaria') OR has_role(auth.uid(),'admin')));

-- ========== SEEDS DE CONQUISTAS ==========
INSERT INTO public.ead_conquistas (codigo, nome, descricao, icone, criterio, xp_bonus) VALUES
  ('primeira_aula','Primeiro passo','Concluiu sua primeira aula','footprints','{"tipo":"aulas_concluidas","meta":1}',20),
  ('aluno_dedicado','Aluno dedicado','Concluiu 10 aulas','book-open','{"tipo":"aulas_concluidas","meta":10}',50),
  ('primeiro_curso','Curso completo!','Concluiu seu primeiro curso','graduation-cap','{"tipo":"cursos_concluidos","meta":1}',100),
  ('explorador','Explorador','Concluiu 5 cursos','compass','{"tipo":"cursos_concluidos","meta":5}',300),
  ('mestre','Mestre do conhecimento','Alcançou 2.000 XP','crown','{"tipo":"xp_total","meta":2000}',200)
ON CONFLICT (codigo) DO NOTHING;
