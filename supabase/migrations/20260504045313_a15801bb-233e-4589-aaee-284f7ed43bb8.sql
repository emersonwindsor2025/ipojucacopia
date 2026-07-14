
-- 1. Restrict SECURITY DEFINER geo functions to secretaria/admin
CREATE OR REPLACE FUNCTION public.get_candidatos_geo(filtro_situacao text DEFAULT NULL::text, filtro_area text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, nome_completo text, como_chamar text, latitude numeric, longitude numeric, situacao_atual text, area_atuacao_desejada text, escolaridade text, quer_empreender boolean, is_pcd boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;
  RETURN QUERY
  SELECT c.id, c.nome_completo, c.como_chamar,
         c.latitude, c.longitude,
         c.situacao_atual, c.area_atuacao_desejada,
         c.escolaridade, c.quer_empreender, c.is_pcd
  FROM candidatos c
  WHERE c.latitude IS NOT NULL AND c.longitude IS NOT NULL
    AND (filtro_situacao IS NULL OR c.situacao_atual = filtro_situacao)
    AND (filtro_area IS NULL OR c.area_atuacao_desejada ILIKE '%' || filtro_area || '%')
  LIMIT 2500;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_candidatos_raio(vaga_lat numeric, vaga_lon numeric, raio_km numeric DEFAULT 15)
 RETURNS TABLE(id uuid, nome_completo text, latitude numeric, longitude numeric, distancia_km numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;
  RETURN QUERY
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
END;
$function$;

CREATE OR REPLACE FUNCTION public.candidatos_por_raio(vaga_lat numeric, vaga_lon numeric, raio_km numeric DEFAULT 15)
 RETURNS TABLE(candidato_id uuid, nome text, distancia_km numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'secretaria'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;
  RETURN QUERY
  SELECT
    c.id,
    c.nome_completo,
    ROUND(CAST(
      ST_Distance(
        c.geom::geography,
        ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography
      ) / 1000 AS numeric), 1) AS distancia_km
  FROM candidatos c
  WHERE c.geom IS NOT NULL
    AND ST_DWithin(
      c.geom::geography,
      ST_SetSRID(ST_MakePoint(vaga_lon, vaga_lat), 4326)::geography,
      raio_km * 1000)
  ORDER BY distancia_km ASC;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_candidatos_geo(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_candidatos_raio(numeric, numeric, numeric) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.candidatos_por_raio(numeric, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_candidatos_geo(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_candidatos_raio(numeric, numeric, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.candidatos_por_raio(numeric, numeric, numeric) TO authenticated;

-- 2. Remove PII (como_chamar) from anonymous email enumeration RPC
CREATE OR REPLACE FUNCTION public.check_candidato_email(p_email text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT jsonb_build_object(
      'exists', true,
      'conta_ativa', COALESCE(c.conta_ativa, false),
      'is_imported', (c.user_id = c.id)
    )
    FROM public.candidatos c
    WHERE LOWER(c.email) = LOWER(p_email) AND c.status = 'ativo'
    LIMIT 1),
    '{"exists": false}'::jsonb
  );
$function$;

-- 3. Tighten perfis_comportamentais: empresa must have a candidatura for THIS candidate AND for one of their own vagas where stage is forwarded — also scope to specific vaga via candidatura
DROP POLICY IF EXISTS "Empresa can view encaminhados perfis" ON public.perfis_comportamentais;
CREATE POLICY "Empresa can view encaminhados perfis"
ON public.perfis_comportamentais FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM candidaturas cand
  JOIN vagas v ON v.id = cand.vaga_id
  JOIN empresas e ON e.id = v.empresa_id
  WHERE cand.candidato_id = perfis_comportamentais.candidato_id
    AND cand.etapa = ANY (ARRAY['encaminhado','entrevista','contratado'])
    AND e.user_id = auth.uid()
));

-- 4. Avatar bucket: disallow listing all files (still public via direct URL)
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
CREATE POLICY "Users can view own avatar via API"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]);
