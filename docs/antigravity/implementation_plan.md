# Technical Debt Resolution - Phase 2: Frontend Estrangulamento Visual

The goal of this phase is to break down the monolithic `Creatives.tsx` dashboard page into modular, maintainable UI components, transition complex React state filtering into URL search parameters for easier sharing, and add contextual skeleton loaders.

## Proposed Changes

### 1. Breaking Down `Creatives.tsx`
**Component:** `src/pages/Creatives.tsx`

Currently, this file is 130KB and handles everything from fetching Data via TanStack query to rendering complex charts and data tables. We will split it.

#### [NEW] [CreativeTable.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/components/creatives/CreativeTable.tsx)
Extract the main data table and its row actions.

#### [NEW] [CreativeFiltersPanel.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/components/creatives/CreativeFiltersPanel.tsx)
Extract the left/top filter sidebars (Status, Platform, Campaigns).

#### [NEW] [CreativeInsightsModal.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/components/creatives/CreativeInsightsModal.tsx)
Extract the AI Insights detailed Dialog/Modal.

#### [MODIFY] [Creatives.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/pages/Creatives.tsx)
Reduce this file to a simple layout container that fetches the global data and passes props or Context down to the new subcomponents.

### 2. URL Search Params State
**Component:** `src/pages/Creatives.tsx` & `src/components/creatives/CreativeFiltersPanel.tsx`

#### [MODIFY] [Creatives.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/pages/Creatives.tsx)
Replace `useState` for active filters (e.g., `selectedCampaigns`, `dateRange`) with `useSearchParams` from `react-router-dom`. This prevents excessive re-renders and allows deep-linking to specific dashboard views.

### 3. Skeleton Loaders
**Component:** `src/components/ui/` & Modules

#### [NEW] [TableSkeleton.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/components/ui/TableSkeleton.tsx)
Create a generic skeleton loader modeled after Shadcn tables to replace the global blocking spinner during data fetching.

#### [MODIFY] [Creatives.tsx](file:///c:/Users/marco/OneDrive/Documents/GitHub/ulbra/src/pages/Creatives.tsx)
Implement `isLoading` state from TanStack query to render the `TableSkeleton` instead of a full-page loader or blank screen.

---

## Verification Plan

### Automated Tests
- Run `npm run lint` and verify there are no unused imports or strict type errors in the new modular components.

### Manual Verification
- Render the local server (`npm run dev`) and navigate to the Creatives page.
- Verify that filtering updates the URL parameters and does not trigger frame-drops or severe UI locks.
- Verify that refreshing the page with URL parameters applied automatically loads the filtered data correctly.
- Simulate a slow 3G network in Chrome Developer Tools to verify that the `TableSkeleton` renders smoothly without cumulative layout shift (CLS).
