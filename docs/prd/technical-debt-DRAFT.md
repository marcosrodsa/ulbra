# Technical Debt Assessment - DRAFT
**Project:** Ulbra
**Date:** 2026-02-22

## Para Revisão dos Especialistas
Este documento consolida os débitos técnicos identificados nas fases de descoberta (Sistema, Database e Frontend). Especialistas (@data-engineer, @ux-design-expert, @qa) devem revisar e adicionar estimativas.

---

### 1. Débitos de Sistema (Arquitetura & Configuração)
*Identificado por: Aria (@architect)*

- **SYS-01:** Mistura de configurações AIOS na raiz (scripts Node iterativos).
- **SYS-02:** Baixa cobertura de testes e ausência de CI lint-checks pre-commit.
- **SYS-03:** Diretório `sql/` misturado com `supabase/`, quebrando padrão de infra.

### 2. Débitos de Database (Schema & Security)
*Identificado por: Pedro (@data-engineer)*
⚠️ **PENDENTE: Revisão do @data-engineer**

- **DB-01 (ALTA):** Controle de Versão de Schema perdido (mais de 50 .sql na raiz alterados manualmente).
- **DB-02 (ALTA):** Uso abusivo de views On-The-Fly (`vw_creative_analysis_complete`) processando cálculos pesados em real-time.
- **DB-03 (ALTA):** Relações de chaves fracas (IDs lógicos sem restrições FK duras), risco de dados órfãos.
- **DB-04 (MÉDIA):** RLS básico e permissivo (Autenticado genérico sem multi-tenant explícito).
- **DB-05 (MÉDIA):** Ausência de índices compostos claros em queries diárias pesadas.

### 3. Débitos de Frontend/UX (UI & Performance)
*Identificado por: Luma (@ux-design-expert)*
⚠️ **PENDENTE: Revisão do @ux-design-expert**

- **FE-01 (ALTA):** Páginas Monolíticas Extremas (ex: `Creatives.tsx` com 130KB e `Budget.tsx` com 60KB).
- **FE-02 (MÉDIA):** Complexidade de Estado (React Context massivo junto a React Query em arquivos gigantes), chance de cascatas de re-render.
- **FE-03 (MÉDIA):** Acessibilidade/Loading Oculta (Falta de skeleton loaders granulares durante buscas na DB, prendendo a tela em spinners globais).

---

### 4. Matriz Preliminar

| ID | Débito | Área | Severidade Inicial | Esforço Est. | Prioridade Arquitetura |
|----|--------|------|--------------------|--------------|------------------------|
| FE-01 | Páginas Monolíticas | Frontend | Crítico | - | 1 |
| DB-02 | View Analítica Pesada | Database | Alto | - | 2 |
| DB-01 | Migrations na Raiz | Infra/DB | Alto | - | 3 |
| DB-03 | Hard FKs faltando | Database | Alto | - | 4 |
| SYS-01| Scripts AIOS soltos | Infra | Baixo | - | 5 |
| SYS-02| CI/Testes Fracos | Infra | Médio | - | 6 |
| DB-04 | RLS Permissivo | Security | Médio | - | 7 |
| DB-05 | Índices Faltantes | Database | Médio | - | 8 |
| FE-02 | Refatoração Estado | Frontend | Médio | - | 9 |
| FE-03 | Skeleton Loaders | UX | Baixo | - | 10 |

---

### 5. Perguntas para Especialistas

**Para @data-engineer:**
1. A conversão imediata de `vw_creative_analysis_complete` para uma `MATERIALIZED VIEW` quebraria os pipelines do Edge Function atuais?
2. Precisamos adotar a CLI do Supabase localmente de forma estrita a partir de agora para consolidar a pasta `sql/`?

**Para @ux-design-expert:**
1. Dado o tamanho de `Creatives.tsx`, a refatoração dele em submódulos deve parar novas features ou podemos fazer progressivamente?
2. Os componentes Shadcn UI básicos devem receber Skeleton Loaders ou as *tabelas complexas* compõem Skeletons específicos?
