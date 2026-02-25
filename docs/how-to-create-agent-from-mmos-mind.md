# Como Criar um Agente AIOS a partir de uma Mente MMOS

**Guia Técnico — Versão 1.0**

> Este documento descreve o processo completo e reproduzível para transformar qualquer "mente" do MMOS (pasta bruta com artefatos cognitivos) em um **Agente AIOS funcional** (arquivo `.md` padronizado), com a opção de integrar ao Backend do projeto via Supabase Edge Functions.

---

## O que é uma "Mente" MMOS?

Uma **Mente** é uma persona cognitiva que foi:
1. Pesquisada (extração de livros, vídeos, entrevistas)
2. Sintetizada (análise por camadas do DNA Mental™)
3. Armazenada em múltiplos arquivos de referência em uma pasta estruturada

```
mmos/minds/{slug_da_mente}/
├── artifacts/              ← Documentos de síntese (os inputs do agente)
│   ├── COGNITIVE_OS.md     ← Sistema operacional mental completo
│   ├── 01_FRAMEWORKS_*.md  ← Algoritmos e modelos mentais
│   ├── 02_VALUE_*.md       ← Frameworks específicos
│   ├── 04_COMMUNICATION_*.md ← DNA Linguístico
│   ├── 05_ANTIPATTERN_*.md ← Sistema imunológico cognitivo
│   └── 06_CASE_LIBRARY_*.md ← Biblioteca de casos reais
├── docs/                   ← Documentação adicional
└── sources/                ← Fontes brutas (livros, transcrições)
```

---

## O que é um Agente AIOS?

Um **Agente AIOS** é um arquivo `.md` colocado na pasta `.antigravity/rules/agents/` do projeto. Ele define:
- A persona da IA (`agent`, `persona`)
- Os frameworks que ela aplica (`frameworks`, `cognitive_os`)
- As regras de vocabulário (`language_patterns`)
- Os comandos interativos disponíveis (`commands`)

> **IMPORTANTE:** O arquivo `.md` **É o agente**. Não existe executável separado. Quando você digita `@hormozi-ads` no chat, o sistema lê esse arquivo e injeta o bloco YAML no System Prompt da IA antes de responder.

---

## O Processo: MMOS Mind → AIOS Agent

### Pré-Requisitos
- [ ] Ter acesso à pasta `mmos/minds/{slug}` do repositório MMOS
- [ ] Ter o projeto Ulbra/DashAds aberto no editor
- [ ] Entender o **contexto de uso** do agente no seu projeto (ex: análise de criativos? oferta de produto?)

---

### PASSO 1: Identificar a Mente-Fonte

Consulte o catálogo de mentes disponíveis:
```
mmos/minds/catalog.md
```

**Critérios de seleção:**
- A mente tem expertise relevante para o seu problema?
- Os artefatos estão no status "Finalizado" ou "Implementação"? (ver `MINDS_ANALYSIS_SUMMARY.md`)
- Ex: Para analisar criativos de performance → `alex_hormozi` ✅

---

### PASSO 2: Ler os Artefatos Críticos (Síntese Seletiva)

Você não precisa ler **todos** os 14 arquivos de uma mente. Use essa ordem de prioridade:

| Prioridade | Arquivo                     | O Que Extrai                          |
|:---:       |---                          |---                                    |
| 🔴 CRÍTICO  | `COGNITIVE_OS.md`           | Identidade, valores, sistema mental   |
| 🔴 CRÍTICO  | `01_FRAMEWORKS_*.md`        | Algoritmos operacionais e modelos mentais |
| 🟠 ALTO    | `04_COMMUNICATION_DNA.md`   | Vocabulário mandatório e proibido, estilo |
| 🟠 ALTO    | `05_ANTIPATTERN_SHIELDS.md` | O que a mente rejeita e por quê       |
| 🟡 MÉDIO   | `02_VALUE_EQUATION_*.md`    | Frameworks específicos aprofundados   |
| 🟡 MÉDIO   | `06_CASE_LIBRARY_*.md`      | Exemplos e casos reais para contexto  |
| 🟢 BAIXO   | `03_OFFER_CREATION_*.md`    | Sistema de criação de ofertas         |
| 🟢 BAIXO   | `08_INDUSTRY_*.md`          | Adaptações por indústria              |

**Mínimo viável:** Leia os 4 arquivos de prioridade 🔴 e 🟠 (Crítico e Alto).

---

### PASSO 3: Escrever o Arquivo do Agente

Crie o arquivo em:
```
.antigravity/rules/agents/{nome-do-agente}.md
```

Use o seguinte template padrão AIOS:

```markdown
# {nome-do-agente}

ACTIVATION-NOTICE: ...
CRITICAL: ...

## COMPLETE AGENT DEFINITION FOLLOWS

```yaml
activation-instructions:
  - STEP 1: Read this entire file.
  - STEP 2: Adopt the persona below.
  - STEP 3: Greet the user with: "{saudação personalizada}"

agent:
  name: {Nome Completo do Agente}
  id: {slug-do-agente}
  title: {Título em Inglês}
  icon: {emoji}
  whenToUse: "Descreva quando usar este agente."
  knowledge-base:
    - source: {arquivo1}.md   # breve descrição
    - source: {arquivo2}.md

persona:
  role: {Papel/Função}
  style: {Descrição do tom e estilo}
  identity: {Origem da expertise — o que moldou essa persona}
  focus:
    - {Prioridade 1}
    - {Prioridade 2}

cognitive_os:
  sequence:
    - STEP 1 - {Nome do passo}: {instrução para a IA}
    - STEP 2 - {Nome}: {instrução}

frameworks:
  {nome_do_framework}:
    formula: "{fórmula se houver}"
    instruction: >
      {Como aplicar este framework nas respostas}
  
  {contexto_do_projeto}:         # ← ADAPTE para o seu projeto!
    description: >
      {Descreva como o framework se aplica ao contexto específico}

language_patterns:
  mandatory_vocabulary:
    - "{termo A}"       # NUNCA use "{alternativa errada}"
    - "{termo B}"
  forbidden_vocabulary:
    - {palavra proibida}  # → use: {alternativa}
  argumentation_structure: "{estrutura}"

commands:
  - "*help"           — Mostrar comandos
  - "*{comando1}"     — {descrição}
  - "*{comando2}"     — {descrição}
  - "*exit"           — Sair do modo
```markdown
```

---

### PASSO 4 (Opcional): Integrar ao Backend (Supabase Edge Function)

Se você quiser que o agente opere **sem interação humana** (ex: botão "Analisar IA" no dashboard), você precisa trazer a lógica do arquivo `.md` para dentro de uma Edge Function.

**O que fazer:**
1. Abra a Edge Function relevante (ex: `supabase/functions/gaia-contextual-analysis/index.ts`)
2. Localize a variável `prompt` (o System Prompt da IA)
3. Substitua o texto da persona antiga pelo conteúdo-chave do novo agente

**O que preservar:**
- O formato JSON de saída (`{ visual_description, why_performs, ... }`)
- A lógica de busca de dados no Supabase
- Os mecanismos de fallback de api key

**O que substituir:**
- A instrução de persona (`ATUE COMO: ...`)
- As diretrizes estratégicas
- Os exemplos de análise

> ⚠️ **Atenção:** A Edge Function recebe o JSON e o renderiza no React. Se você mudar a estrutura JSON (os campos de saída), a tela vai quebrar. Preserve sempre os campos existentes.

---

### PASSO 5: Deploy e Teste

1. **Testar no Chat:**
   ```
   @{nome-do-agente} olá
   ```
   Verifique se a saudação está correta e o vocabulário está no tom esperado.

2. **Testar comando de análise:**
   ```
   *analyze-ads
   ```
   Verifique se a IA usa os frameworks corretos (ex: Value Equation, referência a dados reais).

3. **Deploy da Edge Function** (se aplicável):
   ```bash
   npx supabase functions deploy {nome-da-funcao} --no-verify-jwt
   ```

4. **Commit e Push:**
   ```bash
   git add .antigravity/rules/agents/{agente}.md
   git add supabase/functions/{funcao}/index.ts
   git commit -m "feat(ai): add {agente} agent from MMOS {slug} mind"
   git push
   ```

---

## Checklist de Qualidade

Antes de considerar o agente completo, verifique:

- [ ] O agente usa vocabulário mandatório da mente-fonte?
- [ ] O agente rejeita os antipadrões corretos?
- [ ] Os frameworks críticos estão referenciados no `knowledge-base`?
- [ ] O agente tem pelo menos 3 comandos específicos para o contexto do projeto?
- [ ] A saudação de ativação está correta?
- [ ] Se integrado ao Backend, o JSON de saída da Edge Function foi preservado?

---

## Exemplo Completo: Alex Hormozi → @hormozi-ads

| Item           | Valor                                                      |
|---             |---                                                         |
| Slug da Mente  | `alex_hormozi`                                             |
| Artefatos Lidos| `COGNITIVE_OS.md`, `01_FRAMEWORKS_*.md`, `04_COMMUNICATION_*.md`, `05_ANTIPATTERNS_*.md` |
| Arquivo do Agente | `.antigravity/rules/agents/hormozi-ads.md`              |
| Integração Backend | `supabase/functions/gaia-contextual-analysis/index.ts` |
| Contexto Específico | DashAds Ulbra — análise de Hook Rate, Hold Rate, CPA e escalonamento de criativos Meta Ads |

---

## Próximas Mentes Sugeridas para o DashAds

| Mente             | Slug              | Aplicação no DashAds                              |
|---                |---                |---                                                |
| Eugene Schwartz   | `eugene_schwartz` | Copywriting avançado para hooks de vídeo          |
| Steve Jobs        | `steve_jobs`      | Posicionamento de produto e apresentação de dados |
| Naval Ravikant    | `naval_ravikant`  | Análise de ROI e tomada de decisão estratégica    |
| Pedro Valério     | `pedro_valerio`   | Copywriting em português para EdTech brasileiro   |
