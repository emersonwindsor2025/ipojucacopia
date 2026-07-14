
ALTER TABLE public.candidatos ADD COLUMN IF NOT EXISTS cpf text;

CREATE UNIQUE INDEX IF NOT EXISTS candidatos_cpf_unique_idx
  ON public.candidatos (cpf)
  WHERE cpf IS NOT NULL AND cpf <> '';

UPDATE public.candidatos c
SET cpf = regexp_replace(cm.cpf, '\D', '', 'g')
FROM public.cadastros_mutirao cm
WHERE cm.candidato_id = c.id
  AND cm.cpf IS NOT NULL
  AND (c.cpf IS NULL OR c.cpf = '')
  AND length(regexp_replace(cm.cpf, '\D', '', 'g')) = 11
  AND NOT EXISTS (
    SELECT 1 FROM public.candidatos c2
    WHERE c2.cpf = regexp_replace(cm.cpf, '\D', '', 'g')
      AND c2.id <> c.id
  );
