# Frontend Specification & UX Review
**Project:** Ulbra
**Date:** 2026-02-22

## 1. Stack e Design System

A camada de interface está estruturada sobre uma versão robusta do ecossistema React/Tailwind:

*   **Fundação UI:** Baseia-se inteiramente no padrão `shadcn/ui`, utilizando primitivas não-estilizadas do **Radix UI** (Accordion, Dialog, Select, Toast, etc.).
*   **Design Tokens (Tailwind):** O `tailwind.config.ts` define um Design System claro baseado em CSS Variables (ex: `hsl(var(--primary))`), separando cores de background, foreground, border e componentes específicos como `sidebar`. 
*   **Ícones e Gráficos:** Lucide React para iconografia vetorial e Recharts para visualização de dados complexa.
*   **Formulários:** Integração fluida entre React Hook Form, zod para validação de schema e componentes de entrada (`components/ui/input`, `select`, etc).

## 2. Estrutura de Componentes

A pasta `src/components/` é subdividida em múltiplos domínios funcionais:
- `ui/`: Contém os ~50 blocos fundamentais (botões, inputs, modais) gerados via shadcn. É o núcleo visual do projeto.
- Dominio visual específico: `budget`, `campaign-classifier`, `creatives`, `performance`. Essa modularização indica um esforço para separar lógicas complexas de dashboard em pedaços menores.
- `app/` e `common/`: Possíveis agrupadores para layouts persistentes (sidebar principal, header responsivo).

## 3. Débitos Identificados (Severidade: ALTA e MÉDIA) UX/UI

### 3.1 Páginas Monolíticas (Severidade: ALTA)
Ao analisar o diretório `src/pages/`, observa-se que os arquivos das páginas são extremamente volumosos. 
- **Exemplo Crítico:** `Creatives.tsx` contém **~130KB** de código bruto. `Budget.tsx` contém **~60KB**. 
- **Impacto na UX/DX:** Esses arquivos centralizam regras de negócios, fetchers (TanStack Query), manipulação de estado local massivo e renderização de tabelas densas num único escopo. Isso não só degrada a performance de navegação (Hydration/Parsing time), mas tranca a cadência de desenvolvimento devido a conflitos de merge e lentidão de IDE.

### 3.2 Complexidade de Estado Global vs Local (Severidade: MÉDIA)
O uso pesado da React Context API (`src/contexts/`) rodando junto de `react-query` nas páginas monolíticas frequentemente leva a re-renders em cascata desnecessários em aplicações pesadas de dados (dashboards). A UX pode parecer travada ao aplicar filtros ou interagir com gráficos devido a componentes não-memoizados num arquivo gigante de 130KB.

### 3.3 Acessibilidade Oculta e Loading States Dinâmicos
Embora o Radix UI garanta boa acessibilidade básica (aria-labels, focus locks em modais), as páginas monolíticas geralmente falham em apresentar Skeleton Loaders granulares. É comum em arquivos tão grandes que a tela inteira fique travada num `Spinner` enquanto partes parciais da tabela poderiam ser renderizadas ou cacheadas.

## 4. Recomendações de UI/UX

1. **Refatoração Drástica de Páginas:** Padrão "Smart vs Dumb Components". O `Creatives.tsx` deve ser fatiado imediatamente em `CreativesLayout.tsx`, `CreativesTable.tsx`, `CreativeFiltersPanel.tsx`, `CreativeInsightsModal.tsx`.
2. **Lazy Loading:** Implementar `React.lazy()` nas páginas de dashboards pesadas e modais contextuais que só são renderizados sob demanda de clique (ex: gráficos específicos).
3. **Skeleton Premium:** Evoluir a UX de carregamento, trocando loaders globais rodando sobre views em branco por Skeletons específicos da tabela `shadcn/ui`, preservando a estrutura óssea do layout durante buscas do Supabase.
