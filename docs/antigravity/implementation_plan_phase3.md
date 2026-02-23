# Technical Debt Resolution - Phase 3: DB & Tooling Refinement

The goal of this phase is to resolve the remaining infrastructure and database issues identified in the technical debt assessment, specifically focusing on code quality assurance and database read performance.

## Proposed Changes

### 1. Sistema e Infraestrutura
**Issue:** SYS-02 (Faltam CI Pre-commit Hooks) & SYS-01 (Configurações AIOS soltas)

#### [NEW] .husky/pre-commit
Add a Husky git hook that will trigger `lint-staged` before every commit, ensuring that poorly formatted or error-filled code cannot be committed to the repository.

#### [MODIFY] package.json
Install the `husky` and `lint-staged` developer dependencies. Add a `prepare` script to enable Husky upon `npm install`. Add a `lint-staged` configuration block to run `eslint --fix` on staged `.ts`, `.tsx`, `.js`, and `.jsx` files.

#### [MODIFY] Workspace Directory
Move loose `invoke-seed-*` files (if any exist in root) into a dedicated `.scripts/` folder to reduce root directory clutter.

### 2. Banco de Dados
**Issue:** DB-05 (Índices Faltantes)

#### [NEW] supabase/migrations/0005_add_performance_indexes.sql
Create a new Supabase migration file that adds B-Tree indexes to the `fact_ads_performance_daily` table. specifically targeting the columns used heavily for mapping and filtering (e.g., `date`, `campaign_id`, `ad_id`).

---

## Verification Plan

### Automated Tests
1. Run `npm run lint` manually.
2. Attempt a mock git commit to verify that Husky intercepts the commit and correctly triggers `lint-staged`.

### Manual Verification
1. Review the `supabase/migrations/` folder to assure the new index file is correctly formatted.
2. Verify the root directory is cleaner by confirming the displacement of isolated script files to the `.scripts` folder.
