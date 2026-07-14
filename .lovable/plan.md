## Objetivo
Permitir que cada candidato tenha até **3 CBOs oficiais** no cadastro (principal + 2 secundários), sem quebrar o que já existe.

## Impacto na estrutura funcional

**Baixo.** Já temos toda a base pronta:
- `candidatos.cbo_codigo` / `cbo_titulo` — CBO principal (fica como está, é o "legado" usado por matching, filtros e views).
- `candidato_cbo_sugestoes` — já suporta múltiplas linhas por candidato com `prioridade` (1,2,3) e `status` (pendente/confirmado/rejeitado).

A solução é **reusar `candidato_cbo_sugestoes`** como fonte única dos até 3 CBOs confirmados, evitando criar tabela nova e mantendo o histórico da IA. O `cbo_codigo` na tabela `candidatos` continua espelhando o CBO de `prioridade = 1` (compatibilidade com matching, GeoHub, exports, etc.).

## O que muda

### Banco (migração pequena)
- Constraint: máximo **3 registros com `status='confirmado'`** por candidato (trigger `BEFORE INSERT/UPDATE`).
- Constraint: `prioridade` de confirmados deve ser 1, 2 ou 3 e única por candidato.
- Trigger de sincronização: quando um CBO de `prioridade=1` fica `confirmado`, atualiza `candidatos.cbo_codigo` / `cbo_titulo` / `origem_cbo='manual_multi'`. Se removido/rebaixado, promove o próximo.

### UI — onde aparece a escolha dos 3 CBOs
1. **Cadastro pela Secretaria** (`CadastrarCandidatoDialog`) e **Edição** (`EditarCandidatoDialog`): substituir o `CBOCombobox` único por um bloco "Ocupações CBO (até 3)" com:
   - Slot 1 — Principal (obrigatório se informado)
   - Slot 2 — Secundário (opcional)
   - Slot 3 — Terciário (opcional)
   - Botões "＋ adicionar CBO" / "remover" / "definir como principal".
2. **Importação por currículo (IA)** (`importar-curriculo` + tela de revisão): a IA já sugere até 3; permitir ao operador confirmar 1, 2 ou 3 antes de salvar.
3. **Perfil completo do candidato** (`CandidatoPerfilCompleto`) e cards de listagem: exibir os CBOs confirmados como `CBOBadge` (principal destacado, secundários em outline).
4. **Cadastro público do candidato** (se aplicável): opcional — deixamos só o principal para simplicidade, secundários apenas via Secretaria/IA.

### Matching e busca
- Motor de matching (`match-vaga-candidato`, `calcular-score-candidato`) passa a considerar **qualquer um dos até 3 CBOs** como "aderência ocupacional", com peso maior para o principal.
- Filtros por CBO em `CandidatosPanel` / `GeoHub` passam a consultar `candidato_cbo_sugestoes` (status confirmado) em vez de só `candidatos.cbo_codigo`.

### Enriquecimento IA (`enriquecer-cbo`)
- Mantém o fluxo atual: gera sugestões pendentes. Secretaria confirma até 3 pelo botão "Aprovar" (novo controle "definir prioridade" no card de sugestão).

## O que NÃO muda
- Estrutura de vagas, RLS, views existentes (`vw_vagas_publicas`, GeoHub RPCs).
- Contrato do CBO "principal" com sistemas externos (continua em `candidatos.cbo_codigo`).
- Fluxo do CboCronPanel / GeoCronPanel.

## Entregáveis

1. Migração: trigger de limite (3 confirmados), trigger de sync com `candidatos.cbo_codigo`, índice `(candidato_id, status, prioridade)`.
2. Componente novo `CBOsMultiSelect` (reutilizável) — encapsula os 3 slots.
3. Ajustes em `CadastrarCandidatoDialog`, `EditarCandidatoDialog`, revisão da importação de CV e `CandidatoPerfilCompleto`.
4. Ajuste do matching para usar array de CBOs confirmados.
5. Ajuste do filtro CBO em `CandidatosPanel` (join com sugestões confirmadas).

## Perguntas antes de implementar
1. Os **3 CBOs** devem entrar no matching **com pesos diferentes** (ex.: principal 100%, 2º 70%, 3º 40%) ou todos iguais?
2. No **cadastro público** feito pelo próprio candidato, mantemos só 1 CBO ou já liberamos os 3?
3. Ao confirmar uma nova sugestão da IA quando já existem 3 confirmados, o comportamento é **bloquear** ou **substituir o de menor prioridade**?