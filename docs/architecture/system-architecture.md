# System Architecture
**Project:** Ulbra
**Date:** 2026-02-22
**Version:** 1.0

## 1. Stack Tecnológico Principal

O projeto baseia-se em um stack moderno e robusto para aplicações web, voltado para alta produtividade e performance:

*   **Core:** React 18, TypeScript, Vite (com SWC, port 8080)
*   **Estilização & UI:** Tailwind CSS, Radix UI Primitives, Lucide React (ícones), cva (Class Variance Authority), clsx, tailwind-merge (indica uso de design system próprio/baseado no shadcn/ui)
*   **Roteamento:** React Router DOM (v6)
*   **Gestão de Estado/Dados:** TanStack React Query (v5), Context API
*   **Backend as a Service (BaaS):** Supabase (Authentication, Database, Edge Functions)
*   **Formulários & Validação:** React Hook Form, Zod, @hookform/resolvers
*   **Outros:** Recharts (gráficos), embla-carousel-react, react-day-picker (data), js-yaml, next-themes.
*   **Testes:** Vitest, React Testing Library
*   **Linter:** ESLint (v9)

## 2. Estrutura de Diretórios (Root & /src)

A estrutura segue um padrão de organização modular, focado em responsabilidades separadas:

```
/ (Root)
├── .aios-core/           # Configuração do framework de agentes AIOS
├── docs/                 # Documentação de arquitetura, frontend, relatórios
├── sql/                  # Scripts e schemas do banco de dados (possivelmente Supabase SQL)
├── squads/               # Diretório associado aos clones/squads do AIOS
├── src/                  # Código-fonte da aplicação React
│   ├── components/       # Componentes React visuais (UI, layouts, modais)
│   ├── contexts/         # Contextos da aplicação (React Context API)
│   ├── hooks/            # Custom React hooks
│   ├── integrations/     # Integrações externas (provavelmente clients do Supabase ou outras APIs)
│   ├── lib/              # Funções utilitárias (utils.ts para tailwind-merge)
│   ├── pages/            # View components (rotas completas)
│   └── test/             # Configurações/Utilitários para testes
├── supabase/             # Funções de Edge e banco específico do Supabase
└── (Config files)        # package.json, vite.config.ts, tailwind.config.ts, tsconfig.*.json, etc.
```

## 3. Padrões de Código e Integração

*   **Design System:** Fortemente baseado na construção de componentes modulares utilizando Radix UI e estilizados com Tailwind. A estrutura de `components.json` reforça o uso de uma filosofia similar ao estilo `shadcn/ui`.
*   **Interação com Dados:** O uso massivo do `@tanstack/react-query` sugere chamadas assíncronas padrão com hooks, atrelado ao client do `@supabase/supabase-js`.
*   **AIOS Integration:** A aplicação inclui scripts proprietários (`sync:ide:antigravity`, `validate:parity`) que orquestram comunicação contínua entre a codebase, o ambiente do VS Code e os subagentes.

## 4. Débitos Identificados (Nível de Sistema)

Durante a descoberta superficial, destacam-se alguns pontos estruturais passíveis de melhoria (débitos):

*   **Mistura de Configurações AIOS:** Há muitos arquivos de orquestração (invoke-seed-*, debug_*) na pasta root. Esses scripts avulsos podem causar confusão sobre o padrão de execução e deveriam preferencialmente estar encapsulados numa pasta `.scripts` ou `.dev-tools`.
*   **Testes (Baixa Cobertura Visível):** A pasta `/src/test/` possui apenas 2 arquivos/diretórios, indicando provável baixa cobertura de testes (apesar do Vitest configurado e instalado). Os comandos `eslint` existem, mas não parece haver um workflow de Integração Contínua (CI) que os enforce antes dos commits (pre-commit hooks).
*   **Acoplamento Potencial no Backend:** O diretório `sql/` coexistindo com `supabase/` indica que pode haver duplicação de responsabilidade. Idealmente, todo o schema relacional e as edge functions deveriam habitar a pasta nativa de migração do Supabase.

-- Documento gerado pela fase Coleta: Sistema (Architect)
