
-- Fix views to use SECURITY INVOKER
CREATE OR REPLACE VIEW public.vw_empresa_resumo
WITH (security_invoker = true) AS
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

CREATE OR REPLACE VIEW public.vw_indicadores_live
WITH (security_invoker = true) AS
SELECT
  COUNT(*) AS total_empresas,
  COUNT(*) FILTER (WHERE e.porte = 'mei') AS total_mei,
  COUNT(*) FILTER (WHERE e.porte = 'me') AS total_me,
  COUNT(*) FILTER (WHERE e.porte = 'epp') AS total_epp,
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
