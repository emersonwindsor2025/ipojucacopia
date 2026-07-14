
-- Recriar view com SECURITY INVOKER
DROP VIEW IF EXISTS public.candidatos_distancia_suape;
CREATE VIEW public.candidatos_distancia_suape
WITH (security_invoker = true) AS
SELECT
  c.id,
  c.nome_completo,
  c.area_atuacao_desejada,
  c.situacao_atual,
  c.latitude,
  c.longitude,
  ROUND(CAST(
    ST_Distance(
      c.geom::geography,
      ST_SetSRID(ST_MakePoint(-35.0275, -8.3897), 4326)::geography
    ) / 1000 AS numeric), 1) AS km_ate_suape
FROM candidatos c
WHERE c.geom IS NOT NULL
ORDER BY km_ate_suape ASC;
