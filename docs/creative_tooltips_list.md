# Lista de Tooltips: Detalhamento por Criativo

Esta lista consolida todos os textos de ajuda (tooltips), benchmarks e descrições do algoritmo de saúde encontrados na página de Criativos para replicação em outros projetos.

## 1. Cards de KPI (Cabeçalho)

| Campo | Tooltip / Texto de Ajuda |
| :--- | :--- |
| **Criativos** | Quantidade de anúncios únicos ativos no período selecionado. |
| **Conversões** | Total de leads gerados pelos criativos no período (soma de todas as conversões). |
| **CPL Médio** | **Custo Por Lead.** Investimento total dividido pelo número de conversões. Quanto menor, melhor. |
| **CTR Médio** | **Click-Through Rate.** Percentual de pessoas que clicaram após ver o anúncio. CTR alto indica criativo atrativo. |
| **Investimento** | Valor total investido no período. Respeita os filtros de "Unidade", "Curso" e "Ocultar Branding". |
| **Frequência** | Média de vezes que cada pessoa foi impactada (Impressões Totais / Alcance Agregado). |
| **CPM Médio** | Custo por Mil Impressões. Um CPM alto pode indicar rejeição no leilão ou público muito restrito. |

### Hook Rate (Taxa de Parada)
*   **Título:** Taxa de parada de scroll
*   **Descrição:** Mede se o seu anúncio chamou a atenção e conseguiu "parar o dedo" da pessoa enquanto ela rolava o feed.
*   **Critérios:**
    *   **Vídeo:** Assistiu aos primeiros 3s
    *   **Imagem:** Clicou para expandir ou "ver mais"
*   **Benchmarks:**
    *   **Ótimo:** Vídeo > 25% \| Imagem > 1.0%
    *   **Médio:** Vídeo 15-25% \| Imagem 0.5-1.0%
    *   **Ruim:** Vídeo < 15% \| Imagem < 0.5%

### Hold Rate (Taxa de Retenção)
*   **Título:** Taxa de retenção após o hook
*   **Descrição:** Mede se o conteúdo foi bom o suficiente para segurar o interesse depois que a pessoa parou.
*   **Critérios:**
    *   **Vídeo:** Continuou assistindo até 15s
    *   **Imagem:** Se interessou e clicou no link
*   **Benchmarks:**
    *   **Ótimo:** Vídeo > 30% \| Imagem > 85%
    *   **Médio:** Vídeo 20-30% \| Imagem 60-85%
    *   **Ruim:** Vídeo < 20% \| Imagem < 60%

---

## 2. Filtros e Cabeçalhos da Tabela

| Campo | Tooltip / Texto de Ajuda |
| :--- | :--- |
| **Mín. Leads** | Filtrar por número mínimo de conversões |
| **Mín. Invest.** | Filtrar por investimento mínimo |
| **Reach/Freq** | **Reach (Alcance):** Número de contas únc. que viram o anúncio.<br>**Freq (Frequência):** Média de vezes que cada pessoa viu. Alta freq = Saturação. |
| **Hook %** | **Vídeo:** % que viu 3s (3s/Imp).<br>**Imagem:** CTR Todos (Impacto). |
| **Hold %** | **Vídeo:** % ThruPlay (ThruPlay/3s).<br>**ThruPlay:** Vídeos assistidos por 15s ou até o fim.<br>**Imagem:** Qualidade (Link/Todos). |
| **IA Status** | IA já analisou este criativo (ícone de brilho) |

---

## 3. Algoritmo de Saúde (Saúde Senior / Andrômeda 2026)

### Pesos do Score (0-100)
*   **Eficiência (35%):** CPL vs Meta da Conta
*   **Momentum (30%):** Slope da tendência (CPL subindo/caindo)
*   **Confiança (20%):** Correlação R² ajustada por MAE
*   **Volume (15%):** Amostragem de conversões para confiança estatística

### Pilares (Tooltips de Hover)
*   **Pilar de Saúde:** Pontuação final ponderada de 0-100 refletindo a saúde matemática geral do criativo.
*   **Eficiência:** CPL vs Média da conta.
*   **Momentum / Atenção:** Índice de atenção ou tendência de estabilidade.
*   **Frequência / Fadiga:** Saturação de público.
*   **Volume:** Conversões mínimas para validade estatística.

---

## 4. Mapa de Calor (CPL Heatmap)

**Como interpretar cores (Comparação com a Média):**
*   **Verde Escuro:** CPL ≤ 70% da média (Excelente)
*   **Verde Claro:** CPL 70-90% da média (Bom)
*   **Amarelo:** CPL 90-110% da média (Na média)
*   **Laranja:** CPL 110-130% da média (Alerta)
*   **Vermelho:** CPL > 130% da média (Crítico)

---

## 5. Especificações Técnicas (Handoff para Dev)

Para replicar exatamente a interface e o comportamento, utilize as referências abaixo:

### Componentes UI (Arquitetura)
Os componentes são baseados em Radix UI (via Shadcn/ui):
- **Tooltip:** `@/components/ui/tooltip` (Usado para legendas curtas).
- **HoverCard:** `@/components/ui/hover-card` (Usado para o Widget de Saúde e Preview de Imagem).
- **Badge:** `@/components/ui/badge` (Usado para Status e Pills de Saúde).
- **Icons:** `lucide-react` (Info, Wand2, Sparkles, TrendingUp, etc).

### Palette de Cores (Tailwind CSS)
Utilize estas classes para manter a consistência semântica:
- **Excelente:** `text-emerald-500` ou `bg-emerald-600`.
- **Bom:** `text-emerald-400` ou `bg-emerald-500`.
- **Alerta/Médio:** `text-amber-500` ou `bg-amber-500`.
- **Crítico/Pausar:** `text-red-600` ou `bg-red-600`.
- **IA/Premium:** `text-purple-600` ou `text-blue-600`.

### Mapeamento de Campos (API -> UI)
| Campo UI | Propriedade do Objeto (`row`) | Observação |
| :--- | :--- | :--- |
| **Hook Rate** | `hook_rate` | Exibido como `%`. |
| **Hold Rate** | `hold_rate` | Exibido como `%`. |
| **Reach** | `reach` | Formatado com `toLocaleString()`. |
| **Frequency** | `frequency` | Formatado com `toFixed(2)`. |
| **Saúde Score** | `healthScore.score` | Inteiro 0-100. |
| **Ação Senior** | `healthScore.action` | String (ex: "Escalar", "Pausar"). |

### Lógica do Gráfico de Saúde (SVG Ring)
Para o anel de progresso (Health Score), o cálculo do `strokeDashoffset` (baseado em um raio de 16 e stroke-array de 100) é:
```tsx
strokeDashoffset={100 - (row.healthScore?.score || 0)}
```

### Lógica de Cores Condicionais (Exemplos)
```tsx
// Exemplo Hook Rate
(row.hook_rate > 25) ? "text-emerald-500" : (row.hook_rate >= 15) ? "text-amber-500" : "text-red-500"

// Exemplo Heatmap
const ratio = cpl / avgCPL;
if (ratio <= 0.7) return "bg-emerald-500";
if (ratio <= 0.9) return "bg-emerald-400";
if (ratio <= 1.1) return "bg-yellow-400";
if (ratio <= 1.3) return "bg-orange-400";
return "bg-rose-500";
```

