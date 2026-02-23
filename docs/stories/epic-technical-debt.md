# EPIC: Resolução de Débitos Técnicos (Brownfield Ulbra)
**Date:** 2026-02-22
**Status:** BACKLOG
**Budget Estimado:** R$ 7.050,00 (~47 Horas)

## Objetivo do Épico
Estabilizar a base de código do projeto Ulbra, parando a sangria estrutural do Banco de Dados e garantindo previsibilidade no Frontend antes da adição de maiores escopos (Módulo Analytics Avançado e Gestão de Mídia).

## Escopo
1. **Infra/DB:** Adoção estrita da Supabase CLI, aposentadoria dos SQL's da raiz, adição de Foreign Keys (Hard) no banco. Mover cálculos massivos (`vw_creative_analysis_complete`) para uma VIEW MATERIALIZED otimizada para scale (10x+ mais rápido).
2. **Frontend:** Desidratação do componente monolítico pai `Creatives.tsx` em submódulos burros/inteligentes. Tratamento de Skeletons (UX Loading State) e mitigação da complexidade de estado entre React Router e React Context API atual.

## Critérios de Sucesso
- A conversão de Views Materializadas não quebra o fluxo de coleta da Graph API vindo das Edge Functions (Testes Supabase pgTAP e Shadow Bans pass-rate 100%).
- `Creatives.tsx` passa a ter Skeletons Loading contextuais na tabela principal. (Avaliação no Profiler: Parse Time inicial de 130KB fatiado por code-splitting Lazy).
- Nenhuma migration solta criada na pasta /sql local sem ser via CLI `supabase migration new`.

## Estrutura de Resolução (Stories)

### Fase 1: Fundação do Banco de Dados
- [ ] **Story 1.1:** Mapear e Extrair `sql/` para Baseline Migration (`supabase/migrations/0001_initial_schema.sql`).
- [ ] **Story 1.2:** Injetar FK Constraints rígidos em `fact_creative_insights` e tabelas satélites.
- [ ] **Story 1.3:** Migrar View agregadora `vw_creative_analysis_complete` para uma `MATERIALIZED VIEW` acompanhada de um pg_cron trigger.
- [ ] **Story 1.4:** Limitar políticas RLS para dados Auth JWT estritos visando Multi-Tenant Readiness.

### Fase 2: Estrangulamento Visual (UI/UX)
- [ ] **Story 2.1:** Quebrar `Creatives.tsx` removendo as modais internas para componentes de escopo `components/creatives/`.
- [ ] **Story 2.2:** Transformar filtros locais React State do painel em `SearchParams` da URL, removendo cascata de hooks lentos.
- [ ] **Story 2.3:** Integrar Skeletons (Shadcn) de alta fidelidade às lógicas do TanStack Query em listagens parciais (Creatives/Budget).

## Timeline Provável
2 sprints ágeis integradas ou 1 semana focado integralmente de um Desenvolvedor Full-Stack (com review constante do AI QA/Code-Review Agents).
