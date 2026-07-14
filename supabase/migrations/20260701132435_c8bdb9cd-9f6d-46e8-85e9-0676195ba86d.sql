
-- Candidato pode ler seus próprios CBOs
DROP POLICY IF EXISTS "Candidato le seus proprios cbos" ON public.candidato_cbo_sugestoes;
CREATE POLICY "Candidato le seus proprios cbos"
ON public.candidato_cbo_sugestoes
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = candidato_cbo_sugestoes.candidato_id
      AND c.user_id = auth.uid()
  )
);

-- Candidato pode inserir seus próprios CBOs
DROP POLICY IF EXISTS "Candidato insere seus proprios cbos" ON public.candidato_cbo_sugestoes;
CREATE POLICY "Candidato insere seus proprios cbos"
ON public.candidato_cbo_sugestoes
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = candidato_cbo_sugestoes.candidato_id
      AND c.user_id = auth.uid()
  )
);

-- Candidato pode atualizar seus próprios CBOs
DROP POLICY IF EXISTS "Candidato atualiza seus proprios cbos" ON public.candidato_cbo_sugestoes;
CREATE POLICY "Candidato atualiza seus proprios cbos"
ON public.candidato_cbo_sugestoes
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = candidato_cbo_sugestoes.candidato_id
      AND c.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = candidato_cbo_sugestoes.candidato_id
      AND c.user_id = auth.uid()
  )
);

-- Candidato pode excluir seus próprios CBOs
DROP POLICY IF EXISTS "Candidato exclui seus proprios cbos" ON public.candidato_cbo_sugestoes;
CREATE POLICY "Candidato exclui seus proprios cbos"
ON public.candidato_cbo_sugestoes
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.candidatos c
    WHERE c.id = candidato_cbo_sugestoes.candidato_id
      AND c.user_id = auth.uid()
  )
);
