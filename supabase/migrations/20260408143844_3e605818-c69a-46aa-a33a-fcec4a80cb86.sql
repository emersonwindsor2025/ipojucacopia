
-- Tabela de áreas de atuação padronizadas
CREATE TABLE public.areas_atuacao (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  setor text NOT NULL,
  criado_em timestamp with time zone DEFAULT now()
);

ALTER TABLE public.areas_atuacao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read areas" ON public.areas_atuacao FOR SELECT USING (true);
CREATE POLICY "Admin manage areas" ON public.areas_atuacao FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Secretaria manage areas" ON public.areas_atuacao FOR ALL USING (public.has_role(auth.uid(), 'secretaria'));

-- Tabela catálogo de cursos
CREATE TABLE public.cursos_catalogo (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  tipo text NOT NULL DEFAULT 'livre',
  area_id uuid REFERENCES public.areas_atuacao(id) ON DELETE SET NULL,
  criado_em timestamp with time zone DEFAULT now()
);

ALTER TABLE public.cursos_catalogo ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read cursos" ON public.cursos_catalogo FOR SELECT USING (true);
CREATE POLICY "Admin manage cursos" ON public.cursos_catalogo FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Secretaria manage cursos" ON public.cursos_catalogo FOR ALL USING (public.has_role(auth.uid(), 'secretaria'));

-- Tabela N:N candidato <-> áreas desejadas
CREATE TABLE public.candidato_areas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  area_id uuid NOT NULL REFERENCES public.areas_atuacao(id) ON DELETE CASCADE,
  criado_em timestamp with time zone DEFAULT now(),
  UNIQUE(candidato_id, area_id)
);

ALTER TABLE public.candidato_areas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato own select" ON public.candidato_areas FOR SELECT
  USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_areas.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato own insert" ON public.candidato_areas FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_areas.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato own delete" ON public.candidato_areas FOR DELETE
  USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_areas.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Secretaria read candidato_areas" ON public.candidato_areas FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));
CREATE POLICY "Admin manage candidato_areas" ON public.candidato_areas FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Tabela N:N candidato <-> cursos
CREATE TABLE public.candidato_cursos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  curso_id uuid NOT NULL REFERENCES public.cursos_catalogo(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'desejado',
  criado_em timestamp with time zone DEFAULT now(),
  UNIQUE(candidato_id, curso_id)
);

ALTER TABLE public.candidato_cursos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidato own select" ON public.candidato_cursos FOR SELECT
  USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_cursos.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato own insert" ON public.candidato_cursos FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_cursos.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato own delete" ON public.candidato_cursos FOR DELETE
  USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_cursos.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato own update" ON public.candidato_cursos FOR UPDATE
  USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = candidato_cursos.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Secretaria read candidato_cursos" ON public.candidato_cursos FOR SELECT
  USING (public.has_role(auth.uid(), 'secretaria'));
CREATE POLICY "Admin manage candidato_cursos" ON public.candidato_cursos FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Índices para performance
CREATE INDEX idx_candidato_areas_candidato ON public.candidato_areas(candidato_id);
CREATE INDEX idx_candidato_areas_area ON public.candidato_areas(area_id);
CREATE INDEX idx_candidato_cursos_candidato ON public.candidato_cursos(candidato_id);
CREATE INDEX idx_candidato_cursos_curso ON public.candidato_cursos(curso_id);
CREATE INDEX idx_cursos_catalogo_area ON public.cursos_catalogo(area_id);
