
-- ============================================
-- LOOKUP TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS public.portes (
  id serial PRIMARY KEY,
  codigo text UNIQUE NOT NULL,
  nome text NOT NULL
);
INSERT INTO public.portes (codigo, nome) VALUES
  ('mei', 'MEI'),
  ('me', 'Microempresa'),
  ('epp', 'Empresa de Pequeno Porte'),
  ('media', 'Média Empresa'),
  ('grande', 'Grande Empresa')
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.naturezas_juridicas (
  id serial PRIMARY KEY,
  codigo text UNIQUE NOT NULL,
  nome text NOT NULL
);
INSERT INTO public.naturezas_juridicas (codigo, nome) VALUES
  ('mei', 'Microempreendedor Individual'),
  ('ei', 'Empresário Individual'),
  ('eireli', 'EIRELI'),
  ('ltda', 'Sociedade Limitada'),
  ('sa', 'Sociedade Anônima'),
  ('slu', 'Sociedade Limitada Unipessoal'),
  ('cooperativa', 'Cooperativa'),
  ('associacao', 'Associação')
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.distritos (
  id serial PRIMARY KEY,
  nome text UNIQUE NOT NULL,
  regiao text
);
INSERT INTO public.distritos (nome, regiao) VALUES
  ('Ipojuca (Sede)', 'Urbana'),
  ('Nossa Senhora do Ó', 'Urbana'),
  ('Camela', 'Urbana'),
  ('Porto de Galinhas', 'Litoral'),
  ('Suape', 'Industrial'),
  ('Serraria', 'Rural'),
  ('Todos os Santos', 'Rural')
ON CONFLICT (nome) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.regimes_tributarios (
  id serial PRIMARY KEY,
  codigo text UNIQUE NOT NULL,
  nome text NOT NULL
);
INSERT INTO public.regimes_tributarios (codigo, nome) VALUES
  ('simples', 'Simples Nacional'),
  ('presumido', 'Lucro Presumido'),
  ('real', 'Lucro Real'),
  ('isento', 'Isento/Imune')
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.cnaes_ref (
  id serial PRIMARY KEY,
  codigo text UNIQUE NOT NULL,
  descricao text NOT NULL,
  secao text,
  divisao text
);
INSERT INTO public.cnaes_ref (codigo, descricao, secao, divisao) VALUES
  ('4711-3/02', 'Comércio varejista de mercadorias em geral', 'G', '47'),
  ('5611-2/01', 'Restaurantes e similares', 'I', '56'),
  ('5510-8/01', 'Hotéis', 'I', '55'),
  ('4120-4/00', 'Construção de edifícios', 'F', '41'),
  ('0111-3/01', 'Cultivo de arroz', 'A', '01'),
  ('1931-4/00', 'Fabricação de álcool', 'C', '19'),
  ('0612-6/00', 'Extração de gás natural', 'B', '06'),
  ('3011-3/01', 'Construção de embarcações', 'C', '30'),
  ('8511-2/00', 'Educação infantil - creche', 'P', '85'),
  ('8621-6/01', 'UTI móvel', 'Q', '86')
ON CONFLICT (codigo) DO NOTHING;

-- Enable RLS on lookups (public read)
ALTER TABLE public.portes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.naturezas_juridicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distritos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regimes_tributarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cnaes_ref ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read portes" ON public.portes FOR SELECT USING (true);
CREATE POLICY "Public read naturezas" ON public.naturezas_juridicas FOR SELECT USING (true);
CREATE POLICY "Public read distritos" ON public.distritos FOR SELECT USING (true);
CREATE POLICY "Public read regimes" ON public.regimes_tributarios FOR SELECT USING (true);
CREATE POLICY "Public read cnaes" ON public.cnaes_ref FOR SELECT USING (true);

CREATE POLICY "Admin manage portes" ON public.portes FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manage naturezas" ON public.naturezas_juridicas FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manage distritos" ON public.distritos FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manage regimes" ON public.regimes_tributarios FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin manage cnaes" ON public.cnaes_ref FOR ALL USING (has_role(auth.uid(), 'admin'));

-- ============================================
-- EXPAND empresas TABLE
-- ============================================

ALTER TABLE public.empresas
  ADD COLUMN IF NOT EXISTS cnpj text UNIQUE,
  ADD COLUMN IF NOT EXISTS porte text,
  ADD COLUMN IF NOT EXISTS natureza_juridica text,
  ADD COLUMN IF NOT EXISTS regime_tributario text,
  ADD COLUMN IF NOT EXISTS pct_preenchimento numeric DEFAULT 0;

-- ============================================
-- MODULE TABLES
-- ============================================

-- M2: Localização
CREATE TABLE IF NOT EXISTS public.empresa_localizacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  endereco text,
  bairro text,
  distrito text,
  cep text,
  latitude numeric,
  longitude numeric,
  geom geometry(Point, 4326),
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M3: Responsável
CREATE TABLE IF NOT EXISTS public.empresa_responsavel (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  cargo text,
  telefone text,
  email text,
  cpf text,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M1: CNAEs
CREATE TABLE IF NOT EXISTS public.empresa_cnaes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  cnae_codigo text NOT NULL,
  tipo text DEFAULT 'primario', -- primario | secundario
  criado_em timestamptz DEFAULT now()
);

-- M3: Pessoas / MO
CREATE TABLE IF NOT EXISTS public.empresa_pessoas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  total_funcionarios integer DEFAULT 0,
  funcionarios_ipojuca integer DEFAULT 0,
  pct_mao_obra_local numeric DEFAULT 0,
  vagas_abertas integer DEFAULT 0,
  funcoes_demandadas text[],
  emprega_pcd boolean DEFAULT false,
  qtd_pcd integer DEFAULT 0,
  pct_mulheres_lideranca numeric DEFAULT 0,
  pct_jovens_vulneraveis numeric DEFAULT 0,
  faixa_salarial_predominante text,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M4: Econômico-financeiro
CREATE TABLE IF NOT EXISTS public.empresa_economico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  faturamento_faixa text,
  mercado_atendido text[], -- local, estadual, nacional, exportacao
  pct_fornecedores_locais numeric DEFAULT 0,
  tem_acesso_credito boolean DEFAULT false,
  fontes_credito text[],
  dificuldade_credito text,
  investimento_previsto boolean DEFAULT false,
  investimento_valor_faixa text,
  investimento_tipo text,
  exporta boolean DEFAULT false,
  produtos_exportados text[],
  mercados_destino text[],
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M5: Inovação e Tecnologia
CREATE TABLE IF NOT EXISTS public.empresa_inovacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nivel_digitalizacao integer DEFAULT 1, -- 1 a 5
  usa_ecommerce boolean DEFAULT false,
  plataformas_digitais text[],
  investe_pd boolean DEFAULT false,
  valor_pd_faixa text,
  tem_pi boolean DEFAULT false,
  tipo_pi text[], -- patente, marca, software
  interesse_parceria_academica boolean DEFAULT false,
  instituicoes_interesse text[],
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M6: ESG
CREATE TABLE IF NOT EXISTS public.empresa_esg (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  tem_licenca_ambiental boolean DEFAULT false,
  tipo_licenca text,
  validade_licenca date,
  gera_residuos boolean DEFAULT false,
  tipos_residuos text[],
  volume_residuos_mensal text,
  descarte_adequado boolean DEFAULT false,
  usa_energia_renovavel boolean DEFAULT false,
  tipo_energia text[],
  realiza_acoes_sociais boolean DEFAULT false,
  descricao_acoes_sociais text,
  emprega_comunidades_vulneraveis boolean DEFAULT false,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- M7: Relacionamento com poder público
CREATE TABLE IF NOT EXISTS public.empresa_relacionamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  principais_dificuldades text[],
  participou_programas_anteriores boolean DEFAULT false,
  programas_participados text[],
  interesse_apl boolean DEFAULT false,
  setor_apl text,
  canal_preferido text DEFAULT 'whatsapp',
  nps_score integer,
  nps_comentario text,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id)
);

-- ============================================
-- RLS FOR MODULE TABLES
-- ============================================

ALTER TABLE public.empresa_localizacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_responsavel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_cnaes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_pessoas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_economico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_inovacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_esg ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresa_relacionamento ENABLE ROW LEVEL SECURITY;

-- Macro for all module tables: empresa owner can CRUD, secretaria/admin can read all
DO $$ 
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'empresa_localizacao', 'empresa_responsavel', 'empresa_cnaes',
    'empresa_pessoas', 'empresa_economico', 'empresa_inovacao',
    'empresa_esg', 'empresa_relacionamento'
  ]) LOOP
    EXECUTE format('CREATE POLICY "Empresa owner select %1$s" ON public.%1$s FOR SELECT USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = %1$s.empresa_id AND e.user_id = auth.uid()))', tbl);
    EXECUTE format('CREATE POLICY "Empresa owner insert %1$s" ON public.%1$s FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM empresas e WHERE e.id = %1$s.empresa_id AND e.user_id = auth.uid()))', tbl);
    EXECUTE format('CREATE POLICY "Empresa owner update %1$s" ON public.%1$s FOR UPDATE USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = %1$s.empresa_id AND e.user_id = auth.uid()))', tbl);
    EXECUTE format('CREATE POLICY "Empresa owner delete %1$s" ON public.%1$s FOR DELETE USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = %1$s.empresa_id AND e.user_id = auth.uid()))', tbl);
    EXECUTE format('CREATE POLICY "Secretaria read %1$s" ON public.%1$s FOR SELECT USING (has_role(auth.uid(), ''secretaria''::app_role))', tbl);
    EXECUTE format('CREATE POLICY "Admin manage %1$s" ON public.%1$s FOR ALL USING (has_role(auth.uid(), ''admin''::app_role))', tbl);
  END LOOP;
END $$;

-- ============================================
-- SECRETARIA OPERATIONAL TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS public.programas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  descricao text,
  tipo text, -- capacitacao, credito, incentivo, consultoria
  status text DEFAULT 'ativo',
  data_inicio date,
  data_fim date,
  vagas_total integer,
  criado_em timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inscricoes_programas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  programa_id uuid NOT NULL REFERENCES public.programas(id) ON DELETE CASCADE,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  status text DEFAULT 'inscrito', -- inscrito, aprovado, concluido, desistente
  criado_em timestamptz DEFAULT now(),
  UNIQUE(programa_id, empresa_id)
);

CREATE TABLE IF NOT EXISTS public.apls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  setor text NOT NULL,
  descricao text,
  status text DEFAULT 'formacao', -- formacao, ativo, inativo
  criado_em timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.apl_empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apl_id uuid NOT NULL REFERENCES public.apls(id) ON DELETE CASCADE,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(apl_id, empresa_id)
);

CREATE TABLE IF NOT EXISTS public.visitas_tecnicas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  data_visita date NOT NULL,
  responsavel_visita text,
  objetivo text,
  observacoes text,
  status text DEFAULT 'agendada', -- agendada, realizada, cancelada
  criado_em timestamptz DEFAULT now()
);

-- RLS for secretaria tables
ALTER TABLE public.programas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inscricoes_programas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apl_empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitas_tecnicas ENABLE ROW LEVEL SECURITY;

-- Programas: public read, secretaria/admin manage
CREATE POLICY "Public read programas" ON public.programas FOR SELECT USING (true);
CREATE POLICY "Secretaria manage programas" ON public.programas FOR ALL USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage programas" ON public.programas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Inscrições: empresa inscreve-se, secretaria gerencia
CREATE POLICY "Empresa own inscricoes select" ON public.inscricoes_programas FOR SELECT USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = inscricoes_programas.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Empresa own inscricoes insert" ON public.inscricoes_programas FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM empresas e WHERE e.id = inscricoes_programas.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Secretaria manage inscricoes" ON public.inscricoes_programas FOR ALL USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage inscricoes" ON public.inscricoes_programas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- APLs: public read, secretaria/admin manage
CREATE POLICY "Public read apls" ON public.apls FOR SELECT USING (true);
CREATE POLICY "Secretaria manage apls" ON public.apls FOR ALL USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage apls" ON public.apls FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Empresa own apl select" ON public.apl_empresas FOR SELECT USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = apl_empresas.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Secretaria manage apl_empresas" ON public.apl_empresas FOR ALL USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage apl_empresas" ON public.apl_empresas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Visitas: empresa vê as suas, secretaria gerencia
CREATE POLICY "Empresa own visitas select" ON public.visitas_tecnicas FOR SELECT USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = visitas_tecnicas.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Secretaria manage visitas" ON public.visitas_tecnicas FOR ALL USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage visitas" ON public.visitas_tecnicas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- ============================================
-- EXECUTIVE PANEL TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS public.indicadores_empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  valor numeric NOT NULL,
  unidade text, -- percentual, quantidade, moeda
  periodo text, -- 2024-Q1, 2024, etc.
  criado_em timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nps_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  score integer NOT NULL,
  comentario text,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(empresa_id, ano)
);

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  acao text NOT NULL,
  tabela text,
  registro_id uuid,
  dados_anteriores jsonb,
  dados_novos jsonb,
  criado_em timestamptz DEFAULT now()
);

ALTER TABLE public.indicadores_empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_historico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Secretaria read indicadores" ON public.indicadores_empresas FOR SELECT USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage indicadores" ON public.indicadores_empresas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Empresa own nps select" ON public.nps_historico FOR SELECT USING (EXISTS (SELECT 1 FROM empresas e WHERE e.id = nps_historico.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Empresa own nps insert" ON public.nps_historico FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM empresas e WHERE e.id = nps_historico.empresa_id AND e.user_id = auth.uid()));
CREATE POLICY "Secretaria read nps" ON public.nps_historico FOR SELECT USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage nps" ON public.nps_historico FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Secretaria read audit" ON public.audit_log FOR SELECT USING (has_role(auth.uid(), 'secretaria'::app_role));
CREATE POLICY "Admin manage audit" ON public.audit_log FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- ============================================
-- VIEWS ANALÍTICAS
-- ============================================

CREATE OR REPLACE VIEW public.vw_empresa_resumo AS
SELECT
  e.id,
  e.nome,
  e.cnpj,
  e.porte,
  e.setor,
  e.pct_preenchimento,
  el.distrito,
  el.bairro,
  el.latitude,
  el.longitude,
  ep.total_funcionarios,
  ep.pct_mao_obra_local,
  ep.vagas_abertas,
  ee.faturamento_faixa,
  ee.exporta,
  ei.nivel_digitalizacao,
  es.tem_licenca_ambiental,
  er.nps_score,
  er.canal_preferido
FROM empresas e
LEFT JOIN empresa_localizacao el ON el.empresa_id = e.id
LEFT JOIN empresa_pessoas ep ON ep.empresa_id = e.id
LEFT JOIN empresa_economico ee ON ee.empresa_id = e.id
LEFT JOIN empresa_inovacao ei ON ei.empresa_id = e.id
LEFT JOIN empresa_esg es ON es.empresa_id = e.id
LEFT JOIN empresa_relacionamento er ON er.empresa_id = e.id;

CREATE OR REPLACE VIEW public.vw_indicadores_live AS
SELECT
  COUNT(*) AS total_empresas,
  COUNT(*) FILTER (WHERE porte = 'mei') AS total_mei,
  COUNT(*) FILTER (WHERE porte = 'me') AS total_me,
  COUNT(*) FILTER (WHERE porte = 'epp') AS total_epp,
  AVG(ep.total_funcionarios) AS media_funcionarios,
  AVG(ep.pct_mao_obra_local) AS media_mao_obra_local,
  COUNT(*) FILTER (WHERE ee.exporta = true) AS total_exportadoras,
  AVG(ei.nivel_digitalizacao) AS media_digitalizacao,
  COUNT(*) FILTER (WHERE es.tem_licenca_ambiental = true) AS total_com_licenca,
  AVG(er.nps_score) AS nps_medio
FROM empresas e
LEFT JOIN empresa_pessoas ep ON ep.empresa_id = e.id
LEFT JOIN empresa_economico ee ON ee.empresa_id = e.id
LEFT JOIN empresa_inovacao ei ON ei.empresa_id = e.id
LEFT JOIN empresa_esg es ON es.empresa_id = e.id
LEFT JOIN empresa_relacionamento er ON er.empresa_id = e.id;

-- ============================================
-- TRIGGER: pct_preenchimento
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_pct_preenchimento()
RETURNS TRIGGER AS $$
DECLARE
  v_empresa_id uuid;
  v_total integer := 0;
  v_preenchido integer := 0;
BEGIN
  -- Determine empresa_id from the triggering table
  v_empresa_id := NEW.empresa_id;
  
  v_total := 7; -- 7 module tables
  
  IF EXISTS (SELECT 1 FROM empresa_localizacao WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_responsavel WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_cnaes WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_pessoas WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_economico WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_inovacao WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  IF EXISTS (SELECT 1 FROM empresa_esg WHERE empresa_id = v_empresa_id) THEN v_preenchido := v_preenchido + 1; END IF;
  
  UPDATE empresas SET pct_preenchimento = ROUND((v_preenchido::numeric / v_total) * 100) WHERE id = v_empresa_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Attach trigger to all module tables
CREATE TRIGGER trg_pct_localizacao AFTER INSERT OR DELETE ON public.empresa_localizacao FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_responsavel AFTER INSERT OR DELETE ON public.empresa_responsavel FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_cnaes AFTER INSERT OR DELETE ON public.empresa_cnaes FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_pessoas AFTER INSERT OR DELETE ON public.empresa_pessoas FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_economico AFTER INSERT OR DELETE ON public.empresa_economico FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_inovacao AFTER INSERT OR DELETE ON public.empresa_inovacao FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
CREATE TRIGGER trg_pct_esg AFTER INSERT OR DELETE ON public.empresa_esg FOR EACH ROW EXECUTE FUNCTION fn_pct_preenchimento();
