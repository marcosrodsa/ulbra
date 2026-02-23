# Hand-off: Technical Debt Resolution (Phase 1)
**To:** Dev Team / @data-engineer / @dev
**From:** @architect / @aios-master
**Date:** 2026-02-22
**Epic:** [Epic: Resolução de Débitos Técnicos](../stories/epic-technical-debt.md)

## Contexto do Hand-off
O projeto **Ulbra** finalizou sua fase de *Brownfield Discovery*. O motor do AIOS mapeou débito técnico crítico na arquitetura do Banco de Dados (Supabase). O objetivo desta Fase 1 é estabilizar a camada de DB, para só então refatorarmos o Frontend (Fase 2).

Todos os detalhes investigativos estão na pasta `docs/prd/` e `supabase/docs/`.

## Missão do Desenvolvedor (Fase 1: Database Foundation)
Você deve executar as 4 histórias listadas abaixo, garantindo que o banco de dados principal não perca dados históricos. Siga os passos definidos no [Plano de Implementação](../../.gemini/antigravity/brain/07ca976b-0ba1-41d6-94a5-008e70357d69/implementation_plan.md).

### Escopo de Trabalho:
1. **Story 1.1: Baseline Migration**
   - **Ação:** Identificar os principais arquivos na pasta `sql/` (como `create_creative_analysis_schema_v3.sql`, tabelas de dimensionamento, etc.) e consolidá-los em um único arquivo de migração contínua via Supabase CLI.
   - **Output Esperado:** `supabase/migrations/0001_initial_schema.sql` (ou equivalente).
   - **Regra:** Nenhuma nova criação de arquivo livre na pasta `sql/`.

2. **Story 1.2: Hard Foreign Keys**
   - **Ação:** Criar migration para adicionar restrições explícitas de FK entre `fact_creative_assets` e `fact_creative_insights` (e outras se houver).
   - **Output Esperado:** `supabase/migrations/0002_add_foreign_keys.sql`.

3. **Story 1.3: Materialized View (Alta Prioridade)**
   - **Ação:** Destruir a `vw_creative_analysis_complete` genérica e recriá-la como `MATERIALIZED VIEW`.
   - **Ação:** Criar uma função e um trigger (ou pg_cron) para dar refresh nessa view.
   - **Output Esperado:** `supabase/migrations/0003_materialize_creative_view.sql`.

4. **Story 1.4: Row Level Security (RLS)**
   - **Ação:** Restringir o acesso (SELECT) da nova Materialized View para clientes web (roles `authenticated`).
   - **Output Esperado:** `supabase/migrations/0004_harden_rls_policies.sql`.

## Como Iniciar a Execução
Para o Dev ou Agente AIOS acionado para a tarefa, os comandos de Setup local do Supabase são recomendados:
1. `supabase start` (Se o Docker estiver rodando, para simular o baseline local).
2. Comece codificando o arquivo `0001_initial_schema.sql` coletando as `CREATE TABLE` essenciais da pasta `sql/`.
3. Verifique as quebras na aplicação Web (`npm run dev`) antes de fechar o PR.

**QA Gate:** Quando você (Dev) finalizar, o @qa entrará para verificar se a Materialized View não quebrou os retornos na tela de `Creatives.tsx`.

---
*Bom trabalho!*
