
-- 1) Grants em todas as tabelas base do schema public para authenticated e service_role
DO $$
DECLARE
    tbl record;
    has_priv boolean;
BEGIN
    FOR tbl IN
        SELECT c.relname AS table_name
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE c.relkind = 'r'
           AND n.nspname = 'public'
    LOOP
        SELECT EXISTS (
            SELECT 1 FROM information_schema.role_table_grants
             WHERE grantee = 'authenticated' AND table_schema = 'public' AND table_name = tbl.table_name
               AND privilege_type IN ('SELECT','INSERT','UPDATE','DELETE')
        ) INTO has_priv;
        IF NOT has_priv THEN
            EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl.table_name);
        END IF;

        SELECT EXISTS (
            SELECT 1 FROM information_schema.role_table_grants
             WHERE grantee = 'service_role' AND table_schema = 'public' AND table_name = tbl.table_name
               AND privilege_type IN ('SELECT','INSERT','UPDATE','DELETE')
        ) INTO has_priv;
        IF NOT has_priv THEN
            EXECUTE format('GRANT ALL ON public.%I TO service_role', tbl.table_name);
        END IF;
    END LOOP;
END;
$$;

-- 2) Ampliar política de INSERT em candidaturas para incluir o papel atendente
DROP POLICY IF EXISTS "Secretaria can insert candidaturas" ON public.candidaturas;
CREATE POLICY "Secretaria can insert candidaturas"
  ON public.candidaturas
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'secretaria'::app_role)
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'atendente'::app_role)
  );

DROP POLICY IF EXISTS "Secretaria can update candidaturas" ON public.candidaturas;
CREATE POLICY "Secretaria can update candidaturas"
  ON public.candidaturas
  FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'secretaria'::app_role)
    OR public.has_role(auth.uid(), 'atendente'::app_role)
  );
