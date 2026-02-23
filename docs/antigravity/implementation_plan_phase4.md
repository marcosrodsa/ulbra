# Technical Debt Resolution - Phase 4: Frontend Budget Refactoring

The goal of this phase is to break down the monolithic `Budget.tsx` dashboard page, similar to what was done with `Creatives.tsx`. The file currently contains over 1400 lines, including complex inline chart components and massive CSV export logic.

## Proposed Changes

### 1. Breaking Down `Budget.tsx` Inline Components
**Component:** `src/pages/Budget.tsx` -> `src/components/budget/`

There are several large React components declared linearly at the top of the file. We will extract them to their own modules to clear up the main page component.

#### [NEW] [BudgetCharts.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/components/budget/BudgetCharts.tsx)
Extract the following inline functional components:
- `ChartTooltip`
- `WeeklyComparisonChart`
- `FunnelStrategyChart`
- `PlatformDonutChart`

### 2. Extracting CSV Export Logic
**Logic:** `handleDownloadCsv` inside `Budget.tsx`

The `handleDownloadCsv` function fetches its own data, replicates complex SQL classification logic for courses and units, and generates a Blob. This spans over 300 lines inside the render cycle.

#### [NEW] [budget-csv-export.ts](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/lib/budget-csv-export.ts)
Extract the massive `handleDownloadCsv` function and its internal `classifyRow` logic into a reusable utility function that can be imported and executed.

### 3. Cleaning Up `Budget.tsx`
**Component:** `src/pages/Budget.tsx`

#### [MODIFY] [Budget.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/pages/Budget.tsx)
Import the extracted charts and CSV utility. This will effectively reduce the file size by over 500 lines, making it strictly a layout and data-aggregation orchestrator.

---

## Verification Plan

### Automated Tests
1. Run `npm run lint` and verify there are no unused imports or strict type errors in the separated chart modules or the CSV utility.
2. Ensure the TypeScript compiler `tsc` runs without errors.

### Manual Verification
1. Render the local server (`npm run dev`) and navigate to the Budget page.
2. Verify that the "Evolução Semanal" and "Investimento por Estratégia" charts render properly with the exact same styles.
3. Test the CSV download button on the table rows and verify the `.csv` file is successfully generated with the correct logic.
