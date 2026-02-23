# Technical Debt Assessment - FINAL
**Project:** Ulbra
**Date:** 2026-02-22
*Aprovado por: Data Engineer, UX Expert, QA, Architect*

## Executive Summary
O projeto apresenta uma base tecnológica robusta em Vite/React 18 + Supabase, contudo a saúde relacional e de UI estão degradando a velocidade de desenvolvimento. O esforço imediato deve ser centralizado em arrumar a integridade do banco e desmembrar o Frontend monolítico.
- **Total de débitos validados:** 9
- **Críticos:** 2 | **Altos:** 3 | **Médios:** 4
- **Esforço total estimado:** ~47 horas (Aproximadamente 1 Sprint completa para 1 dev Full-Stack).

## Inventário Completo de Débitos

### Sistema e Infraestrutura
| ID | Débito | Severidade | Horas | Prioridade | Resolução Indicada |
|----|--------|------------|-------|------------|--------------------|
| SYS-01 | Configurações AIOS soltas | Baixo | 1h | 8 | Refatorar `invoke-seed-*` para subdiretório `.scripts`. |
| SYS-02 | Faltam CI Pre-commit Hooks | Médio | 3h | 6 | Configurar Husky + Linting no commit. |

### Database (Validado por @data-engineer)
| ID | Débito | Severidade | Horas | Prioridade | Resolução Indicada |
|----|--------|------------|-------|------------|--------------------|
| DB-01 | Migrations na Raiz (sem tracking) | Crítico | 8h | 1 | Migrar `sql/*.sql` usando Supabase CLI (Dumping + Baseline). |
| DB-02 | View Analítica Pesada | Alto | 4h | 3 | Converter `vw_creative_analysis_complete` para `MATERIALIZED VIEW`. |
| DB-03 | Referências Fracas (Faltam FKs) | Alto | 6h | 4 | Inserir restrições rígidas em colunas ID limitantes. |
| DB-04 | RLS Permissivo para Auth | Médio | 2h | 7 | Limitar linhas exibidas a metadados do JWT (tenant_id, etc). |
| DB-05 | Índices Faltantes | DB-Low | 1h | 9 | `CREATE INDEX idx_campaign_mapped ON fact_ads_performance_daily(...)` |

### Frontend/UX (Validado por @ux-design-expert)
| ID | Débito | Severidade | Horas | Prioridade | Resolução Indicada |
|----|--------|------------|-------|------------|--------------------|
| FE-01 | Páginas Monolíticas Extras | Crítico | 16h | 2 | Desidratar `Creatives.tsx` em submódulos burros/tabelas/forms isolados. |
| FE-02 | Refatoração de Estado Global | Alto | 12h | 5 | Remover re-renders excessivos usando URL Search Params (Next/Router). |
| FE-03 | Fallbacks Bloqueantes (Spinners) | Médio | 4h | 10 | Integrar Suspense + Skeletons (Cumulative Layout Shift seguro). |

## Plano de Resolução e Ordem (Validado por @qa)

O @qa indicou que o Banco deve ser selado *antes* do Frontend para preservar estabilidade de tracking (Prevenção de regressão na leitura da GraphAPI vinda das Edge Functions).

**Fase 1: Selo no Banco (Dias 1-2)**
1. Executar DB-01 (Dumping para `supabase/migrations/`)
2. Integrar SYS-02 para evitar mais lixos não-lintados nas views.
3. Converter view analítica pesada (DB-02).

**Fase 2: Desmembramento Visual (Dias 3-5)**
4. Quebrar `Creatives.tsx` e `Budget.tsx` (FE-01).
5. Ajustar injeção de estado de Dashboard (FE-02).
6. Implementar tabelas com loaders esguios (FE-03).

## Riscos e Mitigações (Gerado no QA Review)
- Downgrade Visual durante a refatoração FE-01. Mitigação: usar branch de refactor long-lived apenas para testes locais de UI.
- Lock de Tabelas alterando chaves DB-03. Mitigação: Rodar `.sql` críticos fora do horário comercial dos cronjobs Edge.

## Critérios de Sucesso
- A página Creatives não trava por mais de 100ms em profiling React.
- Zero código `.sql` fora da pasta do Supabase CLI.
