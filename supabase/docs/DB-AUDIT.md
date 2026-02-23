# Database Security & Debt Audit
**Project:** Ulbra
**Date:** 2026-02-22

## 1. Débitos Identificados (Severidade: ALTA)

### 1.1 Poluição no Controle de Versão de Schema (Migrations vs Root SQL)
A presença massiva de scripts de banco de dados iterados manualmente (v1, v2, v3) fora do diretório oficial `supabase/migrations/` sugere que o repositório perdeu a automação declarativa.
- **Risco:** Quando rodando deploys locais ou em novas branches, é quase impossível reproduzir o banco exatamente igual ao ambiente de produção (a menos que se restaure um snapshot cego). As migrations não estão encadeadas de forma idempotente.

### 1.2 Uso Abusivo de Views On-The-Fly
A `vw_creative_analysis_complete` faz MÚLTIPLOS `LEFT JOIN` e funções agregadoras lógicas (`SUM`, cálulos de CTR em tempo de execução via `CASE WHEN`). 
- **Risco:** Se a base escalar para dezenas/centenas de milhares de linhas, operações diárias na UI baseadas nesta view engasgarão severamente o painel. Falta o uso explícito de `MATERIALIZED VIEWS` e refresh crons.

### 1.3 Relações e Integridade Referencial Fraca
A view agrega tabelas onde as chaves estrangeiras aparentam ser lógicas (ex: `p.entity_id = a.ad_id`) em vez de Foreign Keys (FKs) rígidas aplicadas via DDL nas tabelas. A tabela de Insights vincula ao ID da string "ad_id" sem uma restrição relacional referencial dura.
- **Risco:** Dados órfãos. Um anúncio (ad) deletado ou renomeado nas métricas diárias deixará seus Assets e Insights de LLM órfãos, consumindo armazenamento inútil.

## 2. Débitos Identificados (Severidade: MÉDIA)

- **RLS Básico:** As políticas estão setadas apenas como estáticas para Auth/Service Role. Sem uma divisão aparente por tenant (`tenant_id`/`workspace_id`), todos que logarem no app tem visibilidade da view completa, assumindo que seja uma aplicação "single-org" interna atualmente.
- **Ausência de Índices Claros:** Apenas identificamos índices nas datas de inserção. Colunas chaves sendo filtradas diáriamente (como platform/campaign_id) imploram por índices compostos não declarados. Múltiplos scripts em raiz ("add_missing_reach_frequency.sql") confirmam atualizações ad-hoc sem revisão arquitetural sólida.

## 3. Recomendações Prioritárias

1.  **Refatoração do Supabase Schema:** Consolidar os 50+ .sql na pasta raíz em um snapshot consolidado inicial (`0001_initial_schema.sql`) via Supabase CLI, aposentar scripts soltos, passar a adotar migrations incrementais estritas.
2.  **Materialização de Dados:** Converter a agregação de análise crítica (`vw_creative_analysis_complete`) em View Materializada (`MATERIALIZED VIEW`), ativada proativamente via cron hook (Supabase pg_cron) ou Trigger nos inserts diários de performance.
3.  **Hard Foreign Keys:** Estabelecer vínculos rígidos e regras de cascata entre as tabelas de fatos.
