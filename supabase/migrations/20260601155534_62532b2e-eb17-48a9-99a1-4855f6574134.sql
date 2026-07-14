-- 1. Novas colunas em vagas para perfilamento IA
ALTER TABLE public.vagas
  ADD COLUMN IF NOT EXISTS cbo_codigo text,
  ADD COLUMN IF NOT EXISTS cbo_titulo text,
  ADD COLUMN IF NOT EXISTS cbo_sugerido boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS bairro text,
  ADD COLUMN IF NOT EXISTS endereco_trabalho text,
  ADD COLUMN IF NOT EXISTS dados_tecnicos jsonb,
  ADD COLUMN IF NOT EXISTS perfil_alvo_inferido jsonb,
  ADD COLUMN IF NOT EXISTS vetores_match jsonb,
  ADD COLUMN IF NOT EXISTS classificacao_estrategica jsonb,
  ADD COLUMN IF NOT EXISTS confianca_inferencia text,
  ADD COLUMN IF NOT EXISTS perfilamento_status text DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS perfilamento_em timestamptz,
  ADD COLUMN IF NOT EXISTS observacoes_perfilamento text;

-- 2. Tabela de referência CBO
CREATE TABLE IF NOT EXISTS public.cbos_ref (
  codigo text PRIMARY KEY,
  titulo text NOT NULL,
  familia text,
  descricao text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.cbos_ref TO anon, authenticated;
GRANT ALL ON public.cbos_ref TO service_role;
ALTER TABLE public.cbos_ref ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cbos_ref" ON public.cbos_ref FOR SELECT USING (true);
CREATE POLICY "Admin manage cbos_ref" ON public.cbos_ref FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria manage cbos_ref" ON public.cbos_ref FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));

-- 3. Seed de CBOs mais relevantes para Ipojuca (Suape industrial, Porto de Galinhas turismo, comércio, construção, serviços)
INSERT INTO public.cbos_ref (codigo, titulo, familia) VALUES
('411005','Auxiliar de escritório, em geral','Apoio administrativo'),
('411010','Assistente administrativo','Apoio administrativo'),
('413210','Auxiliar de pessoal','RH'),
('414105','Almoxarife','Logística'),
('414110','Auxiliar de almoxarifado','Logística'),
('414205','Conferente de carga e descarga','Logística'),
('415110','Recepcionista, em geral','Atendimento'),
('421125','Operador de caixa','Atendimento'),
('421305','Telefonista','Atendimento'),
('422105','Atendente de lanchonete','Alimentação'),
('422205','Recepcionista de hotel','Turismo'),
('513205','Cozinheiro geral','Alimentação'),
('513405','Auxiliar de cozinha','Alimentação'),
('513425','Garçom','Alimentação'),
('513505','Atendente de balcão','Alimentação'),
('514120','Faxineiro','Limpeza'),
('514225','Trabalhador da manutenção de edificações','Limpeza'),
('514320','Auxiliar de limpeza','Limpeza'),
('517330','Vigia','Segurança'),
('517410','Porteiro','Segurança'),
('517420','Vigilante','Segurança'),
('521110','Vendedor de comércio varejista','Comércio'),
('521125','Promotor de vendas','Comércio'),
('521140','Repositor de mercadorias','Comércio'),
('522105','Operador de caixa','Comércio'),
('622020','Trabalhador agropecuário em geral','Agro'),
('717005','Servente de obras','Construção'),
('717010','Auxiliar de pedreiro','Construção'),
('717015','Auxiliar de eletricista','Construção'),
('717020','Auxiliar de mecânico','Construção'),
('724105','Mecânico de manutenção industrial','Indústria'),
('724205','Soldador','Indústria'),
('724305','Caldeireiro','Indústria'),
('724410','Eletricista industrial','Indústria'),
('725005','Montador de estruturas metálicas','Indústria'),
('732105','Eletricista de instalações','Construção'),
('733205','Encanador','Construção'),
('782305','Motorista de caminhão','Transporte'),
('782310','Motorista de ônibus rodoviário','Transporte'),
('782410','Operador de empilhadeira','Logística'),
('782505','Ajudante de motorista','Transporte'),
('783205','Carregador (armazém)','Logística'),
('783220','Estivador','Portuário'),
('783225','Trabalhador portuário','Portuário'),
('810105','Operador de equipamento de produção química','Indústria Química'),
('820110','Operador de máquinas (refinaria)','Petróleo'),
('821405','Operador de tratamento de água e efluentes','Indústria'),
('841105','Padeiro','Alimentação'),
('848505','Açougueiro','Alimentação'),
('862105','Operador de utilidades industriais','Indústria'),
('862120','Operador de caldeira','Indústria'),
('862135','Operador de instalações de geração de energia','Energia'),
('911105','Mecânico de manutenção de máquinas','Indústria'),
('914105','Mecânico de manutenção automotiva','Automotivo'),
('951105','Eletricista de manutenção eletroeletrônica','Indústria'),
('991105','Auxiliar de manutenção predial','Manutenção'),
('992105','Coletor de lixo','Serviços'),
('212405','Analista de sistemas','TI'),
('317105','Programador de sistemas','TI'),
('317110','Técnico em desenvolvimento de sistemas','TI'),
('317205','Técnico de suporte ao usuário','TI'),
('322205','Técnico em enfermagem','Saúde'),
('515105','Cuidador de idoso','Saúde'),
('515110','Cuidador de criança','Saúde'),
('203015','Pesquisador em logística','Pesquisa'),
('234505','Professor de educação infantil','Educação'),
('331205','Professor da educação fundamental','Educação'),
('351305','Técnico em administração','Administração'),
('351505','Técnico em contabilidade','Contábil'),
('351715','Técnico em segurança do trabalho','SST'),
('252105','Administrador','Gestão'),
('252210','Contador','Contábil'),
('142305','Gerente de loja e supermercado','Gestão'),
('141410','Gerente de hotel','Turismo'),
('374120','Guia de turismo','Turismo'),
('376225','Recreador','Turismo'),
('513105','Maître','Alimentação'),
('721205','Caldeireiro (montador)','Indústria'),
('723115','Operador de máquinas industriais','Indústria'),
('848405','Magarefe','Alimentação'),
('991305','Manobrista de pátio','Serviços')
ON CONFLICT (codigo) DO NOTHING;

-- 4. Tabela de scores explicáveis (motor de match 3 eixos)
CREATE TABLE IF NOT EXISTS public.scores_match_explicavel (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vaga_id uuid NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  candidato_id uuid NOT NULL REFERENCES public.candidatos(id) ON DELETE CASCADE,
  candidatura_id uuid REFERENCES public.candidaturas(id) ON DELETE CASCADE,
  score_total numeric NOT NULL,
  score_tecnico numeric NOT NULL DEFAULT 0,
  score_comportamental numeric NOT NULL DEFAULT 0,
  score_territorial numeric NOT NULL DEFAULT 0,
  alertas jsonb NOT NULL DEFAULT '[]'::jsonb,
  explicacao_acessivel text,
  recomendacao_trilha text,
  pesos_aplicados jsonb,
  calculado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (vaga_id, candidato_id)
);
GRANT SELECT ON public.scores_match_explicavel TO authenticated;
GRANT ALL ON public.scores_match_explicavel TO service_role;
ALTER TABLE public.scores_match_explicavel ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage scores_match" ON public.scores_match_explicavel
  FOR ALL USING (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Secretaria all scores_match" ON public.scores_match_explicavel
  FOR ALL USING (has_role(auth.uid(),'secretaria'::app_role));
CREATE POLICY "Empresa view own vaga scores" ON public.scores_match_explicavel
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.vagas v JOIN public.empresas e ON v.empresa_id=e.id
    WHERE v.id = scores_match_explicavel.vaga_id AND e.user_id = auth.uid()
  ));
CREATE POLICY "Candidato view own scores" ON public.scores_match_explicavel
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = scores_match_explicavel.candidato_id AND c.user_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_scores_match_vaga ON public.scores_match_explicavel (vaga_id, score_total DESC);
CREATE INDEX IF NOT EXISTS idx_scores_match_candidato ON public.scores_match_explicavel (candidato_id);
CREATE INDEX IF NOT EXISTS idx_vagas_perfilamento_status ON public.vagas (perfilamento_status);