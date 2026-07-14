
-- 1. Habilitar PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Adicionar colunas de geolocalização em candidatos
ALTER TABLE candidatos
  ADD COLUMN IF NOT EXISTS latitude  numeric(10,7),
  ADD COLUMN IF NOT EXISTS longitude numeric(10,7),
  ADD COLUMN IF NOT EXISTS geom      geometry(Point, 4326),
  ADD COLUMN IF NOT EXISTS geo_status text DEFAULT 'pendente';

-- 3. Criar índice espacial
CREATE INDEX IF NOT EXISTS idx_candidatos_geom
  ON candidatos USING GIST(geom);

-- 4. Função para atualizar geom a partir de lat/lng
CREATE OR REPLACE FUNCTION public.atualizar_geom_candidatos()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE candidatos
  SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND geom IS NULL;
$$;

-- 5. Geolocalização em vagas
ALTER TABLE vagas
  ADD COLUMN IF NOT EXISTS latitude  numeric(10,7),
  ADD COLUMN IF NOT EXISTS longitude numeric(10,7),
  ADD COLUMN IF NOT EXISTS geom      geometry(Point, 4326);

-- 6. Índice espacial em vagas
CREATE INDEX IF NOT EXISTS idx_vagas_geom
  ON vagas USING GIST(geom);

-- 7. Função de candidatos por raio de uma vaga
CREATE OR REPLACE FUNCTION public.candidatos_por_raio(
  vaga_lat numeric,
  vaga_lon numeric,
  raio_km  numeric DEFAULT 15
)
RETURNS TABLE(candidato_id uuid, nome text, distancia_km numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    c.id,
    c.nome_completo,
    ROUND(CAST(
      ST_Distance(
        c.geom::geography,
        ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography
      ) / 1000 AS numeric), 1) AS distancia_km
  FROM candidatos c
  WHERE
    c.geom IS NOT NULL
    AND ST_DWithin(
      c.geom::geography,
      ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography,
      raio_km * 1000
    )
  ORDER BY distancia_km ASC;
$$;

-- 8. View: candidatos com distância até Porto de Suape
CREATE OR REPLACE VIEW public.candidatos_distancia_suape AS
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
