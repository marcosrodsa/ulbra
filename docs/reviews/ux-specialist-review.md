## UX Specialist Review (*por @ux-design-expert*)
**Date:** 2026-02-22

### Débitos Validados
| ID | Débito | Severidade | Horas Est. | Prioridade | Impacto UX |
|----|--------|------------|------------|------------|------------|
| FE-01 | Páginas Monolíticas | Crítico | 16h | 1 | A UX da equipe técnica (DX) e a UX final são engolidas por parses gigantes. |
| FE-02 | Refatoração Estado | Alto | 12h | 2 | Cascatas de renderização afetam os filtros de campanha. |
| FE-03 | Skeleton Loaders | Médio | 4h | 3 | UX de carregamento travando interações; Spinners bloqueantes são rudes na experiência do usuário de painéis. |

### Débitos Adicionados
- **FE-04 (MÉDIA):** A densidade visual de *Creatives.tsx* e *Budget.tsx* está muito pesada. O Shadcn UI base funciona bem, mas precisamos de componentes de visualização de tabelas avançados (ex: tanstack-table com virtualização).

### Respostas ao Architect
**1. Dado o tamanho de `Creatives.tsx`, a refatoração deve parar novas features ou podemos fazer progressivamente?**
Devemos usar a estratégia de estrangulamento. Primeiro removemos grandes blocos "puros" para `components/ui` customizados (como painel de insight visual). Nenhuma nova feature no painel Creatives antes de quebrá-lo.

**2. Os componentes Shadcn UI básicos devem receber Skeleton Loaders ou as *tabelas complexas* compõem Skeletons específicos?**
As tabelas complexas devem possuir skeletons específicos que imitem as larguras das colunas para manter estabilidade visual do layout (Cumulative Layout Shift seguro).

### Recomendações de Design
1. Dividir `Creatives.tsx` injetando lazy loading.
2. Trocar lógicas brutas de estado de UI para URLs (Search Params) a fim de compartilhar links contextuais sem estado perdido.
