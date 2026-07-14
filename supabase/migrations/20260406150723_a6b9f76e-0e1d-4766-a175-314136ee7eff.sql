
-- Drop the overly permissive empresa insert policy
DROP POLICY IF EXISTS "Empresa can insert notifications" ON public.notificacoes;

-- Replace with scoped policy: empresa can only notify candidates linked to their own vagas
CREATE POLICY "Empresa insert notification to own candidates"
ON public.notificacoes
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'empresa'::app_role)
  AND EXISTS (
    SELECT 1 FROM candidaturas cand
    JOIN vagas v ON v.id = cand.vaga_id
    JOIN empresas e ON e.id = v.empresa_id
    JOIN candidatos c ON c.id = cand.candidato_id
    WHERE e.user_id = auth.uid()
      AND c.user_id = notificacoes.user_id
  )
);
