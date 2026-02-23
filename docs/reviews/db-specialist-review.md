## Database Specialist Review (*por @data-engineer*)
**Date:** 2026-02-22

### Débitos Validados
| ID | Débito | Severidade | Horas Est. | Prioridade | Notas |
|----|--------|------------|------------|------------|-------|
| DB-01 | Migrations na Raiz | Crítico | 8h | 1 | É urgente passarmos para o padrão da CLI do Supabase. |
| DB-02 | View Analítica Pesada | Alto | 4h | 2 | Concordo plenamente. A `vw_creative_analysis_complete` não vai escalar se dobrarmos as campanhas ativas. |
| DB-03 | Hard FKs faltando | Alto | 6h | 3 | Precisamos garantir a integridade dos `fact_creative_insights` ao `fact_creative_assets`. |
| DB-04 | RLS Permissivo | Médio | 2h | 4 | A RLS deve considerar metadados JWT customizados se formos evoluir para multi-tenant. |
| DB-05 | Índices Faltantes | Baixo | 1h | 5 | Adicionar B-Tree em `ad_id` e `campaign_id`. |

### Débitos Adicionados (Não identificados inicialmente)
- **DB-06 (MÉDIA):** Ausência de um schema isolado para as views analíticas. Atualmente elas vivem em `public`, o que polui a API gerada via PostgREST. Recomendo movê-las para um schema `analytics`.

### Respostas ao Architect
**1. A conversão imediata para `MATERIALIZED VIEW` quebraria os pipelines do Edge Function atuais?**
Não quebra diretamente, MAS as edge functions que buscam os dados da view precisam aceitar o delay do `REFRESH MATERIALIZED VIEW` ou serem elas mesmas os triggers que chamam a função de refresh após injetar dados novos do Meta.

**2. Precisamos adotar a CLI do Supabase localmente de forma estrita?**
Absolutamente sim. Todos aqueles scripts em `sql/` precisam ser congelados em um único dump e inseridos na pasta `supabase/migrations/`.

### Recomendações
1. Fazer o dump das migrations soltas imediatamente (Zero downtime).
2. Aplicar as Hard FKs.
3. Converter a view de dashboards.
