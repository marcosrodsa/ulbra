const fs = require('fs');
const content = fs.readFileSync('src/pages/Budget.tsx', 'utf-8');
const lines = content.split('\n');

// 1. imports
const drawerImportIdx = lines.findIndex(l => l.includes('import { WeeklyDrawer }'));
lines.splice(drawerImportIdx + 1, 0,
    `import { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart } from "@/components/budget/BudgetCharts";`,
    `import { handleDownloadCsv as executeCsvExport } from "@/lib/budget-csv-export";`
);

// 2. remove charts
const tooltipIdx = lines.findIndex(l => l.includes('function ChartTooltip('));
const ptDonutEndIdx = lines.findIndex((l, i) => i > tooltipIdx && l.includes('return null; // Placeholder'));

if (tooltipIdx !== -1 && ptDonutEndIdx !== -1) {
    lines.splice(tooltipIdx, ptDonutEndIdx - tooltipIdx + 2);
} else {
    console.error("Charts not found");
}

// 3. remove csv handler and replace with wrapper
const csvStartIdx = lines.findIndex(l => l.includes('const handleDownloadCsv = React.useMemo('));
const csvEndIdx = lines.findIndex((l, i) => i > csvStartIdx && l.includes('}, [client, effectiveStart, effectiveEnd]);'));

if (csvStartIdx !== -1 && csvEndIdx !== -1) {
    const replacementCsv = `  const handleDownloadCsv = React.useCallback(async (node: any, rangeStart: Date, rangeEnd: Date, clientArg: any) => {
    return executeCsvExport(node, rangeStart, rangeEnd, clientArg);
  }, []);`;
    lines.splice(csvStartIdx - 1, csvEndIdx - csvStartIdx + 2, replacementCsv);
    // -1 on start to catch the comment `// Custom download handler`
    // +2 on length to remove both start and end line completely
} else {
    console.error("CSV Handlers not found");
}

fs.writeFileSync('src/pages/Budget.tsx', lines.join('\n'));
console.log("Safe replace successful.");
