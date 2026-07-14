
-- Buscar candidatos com coordenadas e filtros
CREATE OR REPLACE FUNCTION public.get_candidatos_geo(
  filtro_situacao text DEFAULT NULL,
  filtro_area     text DEFAULT NULL
)
RETURNS TABLE(
  id uuid, nome_completo text, como_chamar text,
  latitude numeric, longitude numeric,
  situacao_atual text, area_atuacao_desejada text,
  escolaridade text, quer_empreender boolean, is_pcd boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.nome_completo, c.como_chamar,
         c.latitude, c.longitude,
         c.situacao_atual, c.area_atuacao_desejada,
         c.escolaridade, c.quer_empreender, c.is_pcd
  FROM candidatos c
  WHERE c.latitude IS NOT NULL AND c.longitude IS NOT NULL
    AND (filtro_situacao IS NULL OR c.situacao_atual = filtro_situacao)
    AND (filtro_area IS NULL
         OR c.area_atuacao_desejada ILIKE '%' || filtro_area || '%')
  LIMIT 2500;
$$;

-- Candidatos dentro de raio de uma vaga
CREATE OR REPLACE FUNCTION public.get_candidatos_raio(
  vaga_lat numeric, vaga_lon numeric,
  raio_km  numeric DEFAULT 15
)
RETURNS TABLE(
  id uuid, nome_completo text,
  latitude numeric, longitude numeric, distancia_km numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.nome_completo, c.latitude, c.longitude,
    ROUND(CAST(
      ST_Distance(
        ST_SetSRID(ST_MakePoint(c.longitude, c.latitude), 4326)::geography,
        ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography
      ) / 1000 AS numeric), 1) AS distancia_km
  FROM candidatos c
  WHERE c.latitude IS NOT NULL
    AND ST_DWithin(
      ST_SetSRID(ST_MakePoint(c.longitude, c.latitude), 4326)::geography,
      ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography,
      raio_km * 1000)
  ORDER BY distancia_km;
$$;
