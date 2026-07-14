
CREATE OR REPLACE FUNCTION public.set_candidato_geo(
  p_candidato_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_status text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_lat IS NOT NULL AND p_lng IS NOT NULL THEN
    UPDATE public.candidatos
       SET latitude = p_lat,
           longitude = p_lng,
           geom = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
           geo_status = COALESCE(p_status, 'ok'),
           geo_atualizado_em = now()
     WHERE id = p_candidato_id;
  ELSE
    UPDATE public.candidatos
       SET geo_status = COALESCE(p_status, 'erro'),
           geo_atualizado_em = now()
     WHERE id = p_candidato_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_candidato_geo(uuid,double precision,double precision,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_candidato_geo(uuid,double precision,double precision,text) TO service_role;

-- garante a coluna de auditoria
ALTER TABLE public.candidatos
  ADD COLUMN IF NOT EXISTS geo_atualizado_em timestamptz;
