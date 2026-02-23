const fs = require('fs');

function run() {
    const budgetPath = 'src/pages/Budget.tsx';
    const content = fs.readFileSync(budgetPath, 'utf-8');
    const lines = content.split('\n');

    // 1. Find boundaries of charts
    const tooltipIdx = lines.findIndex(l => l.includes('function ChartTooltip('));
    const ptDonutEndIdx = lines.findIndex((l, i) => i > tooltipIdx && l.includes('return null; // Placeholder'));

    if (tooltipIdx === -1 || ptDonutEndIdx === -1) {
        throw new Error("Charts not found!");
    }

    const chartsCode = lines.slice(tooltipIdx, ptDonutEndIdx + 2).join('\n');

    // WRITE BudgetCharts.tsx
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

    // 2. Find boundaries of CSV export
    const csvStartIdx = lines.findIndex(l => l.includes('const handleDownloadCsv = React.useMemo('));
    const csvEndIdx = lines.findIndex((l, i) => i > csvStartIdx && l.includes('}, [client, effectiveStart, effectiveEnd]);'));

    if (csvStartIdx === -1 || csvEndIdx === -1) {
        throw new Error("CSV logic not found!");
    }

    // Rewrite CSV code for extraction
    const csvRawLines = lines.slice(csvStartIdx, csvEndIdx + 1);
    const csvRawInner = csvRawLines.join('\n')
        .replace('const handleDownloadCsv = React.useMemo(() => ', '')
        .replace(', [client, effectiveStart, effectiveEnd]);', ';');

    const csvFileCode = `import { format } from "date-fns";

export const handleDownloadCsv = ` + csvRawInner;

    fs.mkdirSync('src/lib', { recursive: true });
    fs.writeFileSync('src/lib/budget-csv-export.ts', csvFileCode);

    // 3. Modifying Budget.tsx cleanly
    // A) Insert imports
    const drawerImportIdx = lines.findIndex(l => l.includes('import { WeeklyDrawer }'));
    lines.splice(drawerImportIdx + 1, 0,
        `import { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart } from "@/components/budget/BudgetCharts";`,
        `import { handleDownloadCsv as executeCsvExport } from "@/lib/budget-csv-export";`
    );

    // B) Remove charts (re-evaluate indexes due to shifting)
    const newTooltipIdx = lines.findIndex(l => l.includes('function ChartTooltip('));
    const newPtDonutEndIdx = lines.findIndex((l, i) => i > newTooltipIdx && l.includes('return null; // Placeholder'));
    lines.splice(newTooltipIdx, newPtDonutEndIdx - newTooltipIdx + 2);

    // C) Remove CSV and rewrite (re-evaluate indexes)
    const newCsvStartIdx = lines.findIndex(l => l.includes('const handleDownloadCsv = React.useMemo('));
    const newCsvEndIdx = lines.findIndex((l, i) => i > newCsvStartIdx && l.includes('}, [client, effectiveStart, effectiveEnd]);'));

    const replacementCsv = `  const handleDownloadCsv = React.useCallback(async (node: any, rangeStart: Date, rangeEnd: Date, clientArg: any) => {
    return executeCsvExport(node, rangeStart, rangeEnd, clientArg);
  }, []);`;

    lines.splice(newCsvStartIdx - 1, newCsvEndIdx - newCsvStartIdx + 2, replacementCsv);

    fs.writeFileSync(budgetPath, lines.join('\n'));
    console.log("Extraction and Refactoring OK!");
}

run();
