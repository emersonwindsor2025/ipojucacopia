
-- 1) Tabela de notificações EAD
CREATE TABLE IF NOT EXISTS public.ead_notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id uuid NOT NULL,
  curso_id uuid,
  tipo text NOT NULL DEFAULT 'novo_curso',
  titulo text NOT NULL,
  mensagem text,
  lida boolean NOT NULL DEFAULT false,
  criada_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ead_notif_cand ON public.ead_notificacoes(candidato_id, lida, criada_em DESC);

ALTER TABLE public.ead_notificacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage notif" ON public.ead_notificacoes
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Secretaria view notif" ON public.ead_notificacoes
  FOR SELECT USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Candidato view own notif" ON public.ead_notificacoes
  FOR SELECT USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = ead_notificacoes.candidato_id AND c.user_id = auth.uid()));
CREATE POLICY "Candidato update own notif" ON public.ead_notificacoes
  FOR UPDATE USING (EXISTS (SELECT 1 FROM candidatos c WHERE c.id = ead_notificacoes.candidato_id AND c.user_id = auth.uid()));

-- 2) Trigger: novo curso publicado -> notificar candidatos da área
CREATE OR REPLACE FUNCTION public.fn_ead_notificar_novo_curso()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'publicado'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'publicado') THEN
    INSERT INTO public.ead_notificacoes (candidato_id, curso_id, tipo, titulo, mensagem)
    SELECT DISTINCT ca.candidato_id, NEW.id, 'novo_curso',
           'Novo curso na sua área: ' || NEW.titulo,
           COALESCE(NEW.descricao, 'Confira o novo curso disponível.')
      FROM public.candidato_areas ca
      JOIN public.candidatos c ON c.id = ca.candidato_id
     WHERE NEW.area_id IS NOT NULL
       AND ca.area_id = NEW.area_id
       AND COALESCE(c.status,'ativo') = 'ativo';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ead_notificar_novo_curso ON public.ead_cursos;
CREATE TRIGGER trg_ead_notificar_novo_curso
AFTER INSERT OR UPDATE OF status ON public.ead_cursos
FOR EACH ROW EXECUTE FUNCTION public.fn_ead_notificar_novo_curso();

-- 3) Recomendação por gap de skills das vagas abertas
CREATE OR REPLACE FUNCTION public.ead_recomendados_por_gap(p_candidato_id uuid)
RETURNS TABLE (
  curso_id uuid,
  titulo text,
  capa_url text,
  nivel text,
  area_id uuid,
  area_nome text,
  carga_horaria_min int,
  skills_cobertas text[],
  gap_score int
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_skills_cand text[];
BEGIN
  SELECT COALESCE(skills, '{}'::text[]) INTO v_skills_cand
    FROM public.candidatos WHERE id = p_candidato_id;

  RETURN QUERY
  WITH skills_vagas AS (
    SELECT lower(trim(s.skill)) AS skill, COUNT(*)::int AS freq
      FROM public.vagas v
      CROSS JOIN LATERAL jsonb_array_elements_text(
        COALESCE(v.perfil_tecnico->'skills', v.perfil_tecnico->'habilidades', '[]'::jsonb)
      ) AS s(skill)
     WHERE v.status IN ('aberta','publicada','ativa')
       AND s.skill IS NOT NULL AND length(trim(s.skill)) > 0
     GROUP BY 1
  ),
  gaps AS (
    SELECT skill, freq
      FROM skills_vagas
     WHERE NOT EXISTS (
       SELECT 1 FROM unnest(v_skills_cand) cs
        WHERE lower(trim(cs)) = skills_vagas.skill
     )
  ),
  ja_matriculado AS (
    SELECT curso_id FROM public.ead_matriculas WHERE candidato_id = p_candidato_id
  )
  SELECT c.id, c.titulo, c.capa_url, c.nivel, c.area_id, a.nome,
         c.carga_horaria_min,
         ARRAY(
           SELECT g.skill FROM gaps g
            WHERE EXISTS (
              SELECT 1 FROM unnest(c.tags) t WHERE lower(trim(t)) = g.skill
            )
         ) AS skills_cobertas,
         COALESCE(SUM(g.freq), 0)::int AS gap_score
    FROM public.ead_cursos c
    LEFT JOIN public.areas_atuacao a ON a.id = c.area_id
    LEFT JOIN gaps g ON EXISTS (
      SELECT 1 FROM unnest(c.tags) t WHERE lower(trim(t)) = g.skill
    )
   WHERE c.status = 'publicado'
     AND c.id NOT IN (SELECT curso_id FROM ja_matriculado)
   GROUP BY c.id, a.nome
  HAVING COALESCE(SUM(g.freq), 0) > 0
   ORDER BY gap_score DESC
   LIMIT 12;
END;
$$;

-- 4) Bucket de certificados (privado)
INSERT INTO storage.buckets (id, name, public) VALUES ('ead-certificados', 'ead-certificados', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Cert read own" ON storage.objects;
CREATE POLICY "Cert read own" ON storage.objects FOR SELECT
USING (
  bucket_id = 'ead-certificados' AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'secretaria'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.ead_certificados cert
      JOIN public.ead_matriculas m ON m.id = cert.matricula_id
      JOIN public.candidatos c ON c.id = m.candidato_id
      WHERE cert.pdf_url = storage.objects.name AND c.user_id = auth.uid()
    )
  )
);

DROP POLICY IF EXISTS "Cert write service" ON storage.objects;
CREATE POLICY "Cert write service" ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'ead-certificados' AND (
    has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'secretaria'::app_role)
  )
);
