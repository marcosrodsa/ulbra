# Hand-off: Technical Debt Resolution (Phase 2 - Frontend)
**To:** Dev Team / @dev / @ux-design-expert
**From:** @architect / @aios-master
**Date:** 2026-02-22
**Epic:** [Epic: Resolução de Débitos Técnicos](../stories/epic-technical-debt.md)

## Contexto do Hand-off
O Banco de Dados (Phase 1) foi selado e otimizado com a nova Materialized View. Agora é hora de aliviar o Frontend. O painel principal (`src/pages/Creatives.tsx`) se tornou um "Deus Component" com 130KB. O objetivo desta Fase 2 é particioná-lo para que a navegação do usuário e a manutenção do time voltem a ser fluidas.

Siga fielmente as histórias definidas no [Plano de Implementação](../../.gemini/antigravity/brain/07ca976b-0ba1-41d6-94a5-008e70357d69/implementation_plan.md).

## Missão do Desenvolvedor (Fase 2: Estrangulamento Visual)

### Escopo de Trabalho:

1. **Story 2.1: Particionamento do Panel Principal (`Creatives.tsx`)**
   - **Ação:** Mover a tabela gigante (`DataTable` de criativos) para `src/components/creatives/CreativeTable.tsx`.
   - **Ação:** Mover os painéis de Insight da AI (os modais) para `src/components/creatives/CreativeInsightsModal.tsx`.
   - **Regra UX:** O arquivo `Creatives.tsx` deve virar primariamente um *Container Layout* passando `props` estritas ou provendo Contexto se absolutamente necessário para os filhos.

2. **Story 2.2: Transição de Estado Local para URL State (Search Params)**
   - **Ação:** Em vez do painel de Criativos manter os filtros de "Campanhas" e "Status" escondidos em `const [filters, setFilters] = useState(...)`, mova esse controle para `useSearchParams` do React Router.
   - **Benefício:** Evita cascatas de re-render indesejadas provocadas pelo Contexto/React Query e permite o compartilhamento de Dashboards linkados.

3. **Story 2.3: UX Skeleton Premium**
   - **Ação:** Parecer de tela em branco ou Loader global girando incomoda stakeholders. Crie `src/components/ui/TableSkeleton.tsx` simulando linhas de tabela do Shadcn UI.
   - **Ação:** Vincular o booleano `isLoading` do `useQuery` de Criativos a este skeleton na tela principal.

## Como Iniciar a Execução
- Se usar o agente, ative `@dev` instruindo ele a lidar primariamente com o Typescript/React na pasta `/src`.
- Rode localmente via `npm run dev` constantemente para ver se os Imports e Typings vazaram na quebra do código. O arquivo `Creatives.tsx` importa extensivamente bibliotecas como `Lucide`, `Recharts` e componentes `ui/*`. Certifique-se que o código fatiado carregue as dependências com ele.

**QA Gate:** Ao finalizar, o `Creatives.tsx` não pode travar a tela por mais de 500ms durante o Parsing inicial (Teste no Chrome Profiler se atuando manualmente).

---
*Bom trabalho!*
