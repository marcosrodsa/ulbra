## QA Review - Technical Debt Assessment (*por @qa*)
**Date:** 2026-02-22

### Gate Status: [APPROVED]

### Gaps Identificados
- **Testes de Integração:** O DRAFT não explicitou como vamos cobrir a view `vw_creative_analysis_complete` após sua refatoração para Materialized View (E2E API Tests).
- **Desempenho:** Falta uma baseline de medição de tempo de parse das páginas de frontend atuais para medirmos as vitórias após a separação de código.

### Riscos Cruzados
| Risco | Áreas Afetadas | Mitigação |
|-------|----------------|-----------|
| Downgrade Visual durante Refactor | Frontend, UX | A adoção de Skeletons só deve ocorrer *após* fatiarmos os modais das tabelas pesadas. |
| Locks no Banco ao Criar FKs Fortes | Database | Executar a transição para chaves FKs rítmicas nas janelas de manutenção (madrugada), avisando os cronjobs Edge que rodam à noite. |
| Edge Functions parando com a nova View | Infra, Database | Testar a nova View Materializada no staging *lado a lado* da antiga, alterando as policies. |

### Dependências Validadas
A ordem sugerida no DRAFT precisa ser invertida no tocante as Views de Database:
1. **BLOQUEIO:** Não podemos fixar as restrições FK duras (DB-03) sem antes parar a gravação massiva vinda do frontend direto (caso haja).
2. **RESOLUÇÃO:** A arquitetura precisa consertar os scripts raiz (DB-01) para CLI *antes* sequer de tocar no arquivo do Frontend (FE-01). Se quebrarmos o backend enquanto migramos o FE, perderemos rastreabilidade.

### Testes Requeridos
- Cypress/Playwright para navegar na página de Creatives limitando velocidade de rede para provar estabilidade e carregamento via Skeletons.
- Supabase pgTAP para testar a View Materializada Nova vs Antiga durante o shadow-ban da versão `v3`.

### Parecer Final
O Assessment da Aria (DRAFT) foi excelente. Validemos os esforços para consertarmos as dores imediatas dos desenvolvedores e dos usuários. Aprovado para gerar a visão executiva e épicos.
