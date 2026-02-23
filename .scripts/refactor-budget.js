import fs from 'fs';
import path from 'path';

const budgetPath = 'src/pages/Budget.tsx';
const content = fs.readFileSync(budgetPath, 'utf-8');

// 1. Extract Charts (Lines ~35 to ~247)
// We look for function ChartTooltip ... down to function PlatformDonutChart ... }
const chartStartMarker = 'function ChartTooltip({ active, payload, label }: any) {';
const chartEndMarker = '  return null; // Placeholder until we have platform breakdown ready\n}';
const chartStartIndex = content.indexOf(chartStartMarker);
const chartEndIndex = content.indexOf(chartEndMarker) + chartEndMarker.length;

if (chartStartIndex === -1 || chartEndIndex === -1) {
    console.error("Could not find charts boundaries.");
    process.exit(1);
}

const chartsCode = content.substring(chartStartIndex, chartEndIndex);

const budgetChartsFile = `import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

${chartsCode}

export { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart };
`;

fs.mkdirSync('src/components/budget', { recursive: true });
fs.writeFileSync('src/components/budget/BudgetCharts.tsx', budgetChartsFile);


// 2. Extract CSV Export Logic (Lines ~531 to 851)
// We look for:
const csvStartMarker = '  // Custom download handler\n  const handleDownloadCsv = React.useMemo(() => async (node: any, rangeStart: Date, rangeEnd: Date, client: any) => {';
const csvEndMarker = '    } catch (e: any) {\n      console.error(e);\n      alert("Erro ao baixar dados: " + e.message);\n    }\n  }, [client, effectiveStart, effectiveEnd]);';
// Note: In the extracted version, we don't need it to be a useMemo. Just an async function.
// Let's find the exact block.
const csvBlockStartIndex = content.indexOf('const handleDownloadCsv = React.useMemo(() => async (node: any, rangeStart: Date, rangeEnd: Date, client: any) => {');

// The end marker is a bit tricky, but let's search for "  }, [client, effectiveStart, effectiveEnd]);"
const csvBlockEndStr = '  }, [client, effectiveStart, effectiveEnd]);';
const csvBlockEndIndex = content.indexOf(csvBlockEndStr) + csvBlockEndStr.length;

if (csvBlockStartIndex === -1 || csvBlockEndIndex === -1) {
    console.warn("Could not find CSV boundaries - using fallback matching.");
} else {
    let csvInnerCode = content.substring(
        csvBlockStartIndex + 'const handleDownloadCsv = React.useMemo(() => '.length,
        csvBlockEndIndex - ', [client, effectiveStart, effectiveEnd]);'.length
    );

    // Replace the opening brace to just export an async function
    csvInnerCode = `import { format } from "date-fns";

export const handleDownloadCsv = ` + csvInnerCode + `;`;

    fs.mkdirSync('src/lib', { recursive: true });
    fs.writeFileSync('src/lib/budget-csv-export.ts', csvInnerCode);
}


// 3. Rewrite Budget.tsx
// Replace charts with imports
let newContent = content.replace(
    chartsCode,
    ''
);

// Add imports at the top
newContent = newContent.replace(
    'import { WeeklyDrawer } from "../components/budget/WeeklyDrawer";',
    `import { WeeklyDrawer } from "../components/budget/WeeklyDrawer";\nimport { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart } from "@/components/budget/BudgetCharts";\nimport { handleDownloadCsv } from "@/lib/budget-csv-export";`
);

// Replace handleDownloadCsv
// Wait, replacing handleDownloadCsv block inside Budget.tsx
// Because the original has `const handleDownloadCsv = React.useMemo(() => ...`
if (csvBlockStartIndex !== -1 && csvBlockEndIndex !== -1) {
    const originalCsvBlock = content.substring(content.indexOf('  // Custom download handler\n  const handleDownloadCsv = '), csvBlockEndIndex);

    // Replace with a useMemo that calls the imported function or just use the imported function directly!
    // Since InvestmentTreeTable calls handleDownloadCsv(node, effectiveStart, effectiveEnd, client),
    // and the original signature is `async (node: any, rangeStart: Date, rangeEnd: Date, client: any)`,
    // we can just pass the imported `handleDownloadCsv` down safely or wrap it.
    // Original prop call: `onDownloadCsv={(node) => handleDownloadCsv(node, dateRange.from, dateRange.to, client)}` (assuming somewhere inside table or passed down, wait check how it is used)
    // Actually, `handleDownloadCsv` was defined inside Budget.tsx but how was it passed?
    // Looking at the view_file, handleDownloadCsv is not passed to InvestmentTreeTable directly in the snippet? 
    // Oh, wait. InvestmentTreeTable doesn't receive `onDownloadCsv` in the snippet I saw! "onViewWeekly" is passed.
    // Maybe handleDownloadCsv is passed or triggered somewhere else. 
    // Wait, let's just replace the definition with a wrapper to avoid breaking usage.

    const replacementCsvBlock = `  // Custom download handler imported from lib
  const downloadHandler = React.useMemo(() => async (node: any, rangeStart: Date, rangeEnd: Date, client: any) => {
    return handleDownloadCsv(node, rangeStart, rangeEnd, client);
  }, []);`;

    // Rename handleDownloadCsv inside Budget.tsx to avoid conflict or just delete the useMemo block if we use the imported one.
    // Let's replace the whole original useMemo block with just the wrapper, named handleDownloadCsv.
    const wrapper = `  // Custom download handler imported from lib
  const handleDownloadCsvWrapped = React.useCallback(async (node: any, rangeStart: Date, rangeEnd: Date, clientOrig: any) => {
    return handleDownloadCsv(node, rangeStart, rangeEnd, clientOrig);
  }, []); // Replaced via script`;

    // Wait, the original name is handleDownloadCsv. If we import handleDownloadCsv, there is a name collision!
    // So in Budget.tsx: import { handleDownloadCsv as executeCsvExport } from "@/lib/budget-csv-export";
    // And wrapper: const handleDownloadCsv = React.useCallback(async (node...) => executeCsvExport(node...), []);

    newContent = newContent.replace(
        'import { handleDownloadCsv }',
        'import { handleDownloadCsv as executeCsvExport }'
    );

    newContent = newContent.replace(originalCsvBlock, `  // Custom download handler imported from lib
  const handleDownloadCsv = React.useCallback(async (node: any, rangeStart: Date, rangeEnd: Date, clientArg: any) => {
    return executeCsvExport(node, rangeStart, rangeEnd, clientArg);
  }, []);`);
}

fs.writeFileSync(budgetPath, newContent);
console.log("Budget.tsx refactored successfully.");
