import fs from 'fs';

let lines = fs.readFileSync('src/pages/Creatives.tsx', 'utf-8').split(/\r?\n/);

// 1. Imports
let outLines = [];
for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('import { CplEvolutionChart }')) {
        outLines.push('import { useSearchParams } from "react-router-dom";');
        outLines.push(lines[i]);
    } else if (lines[i].includes('import { CplSparkline }')) {
        outLines.push('import { CreativeTable } from "@/components/creatives/CreativeTable";');
        outLines.push(lines[i]);
    } else {
        outLines.push(lines[i]);
    }
}
lines = outLines;
outLines = [];

// 2. States Update
let inStates = false;
let statesDone = false;
for (let i = 0; i < lines.length; i++) {
    if (!statesDone && lines[i].includes('const [sortBy, setSortBy] = React.useState')) {
        inStates = true;
        // Output new states
        outLines.push(`    // Sort and pagination from URL
    const [searchParams, setSearchParams] = useSearchParams();

    const sortBy = searchParams.get("sortBy") || "status";
    const sortDir = (searchParams.get("sortDir") as "asc" | "desc") || "asc";
    const currentPage = parseInt(searchParams.get("page") || "1", 10);
    const minConversions = parseInt(searchParams.get("minConv") || "0", 10);
    const minInvestment = parseInt(searchParams.get("minInv") || "0", 10);
    const viewMode = (searchParams.get("view") as "list" | "grid") || "list";
    const onlyActive = searchParams.get("onlyActive") !== "false"; // Default true
    const creativeType = searchParams.get("type") || "all";
    const itemsPerPage = 100;

    const updateParam = React.useCallback((key: string, value: string | null) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            if (value === null || value === "") next.delete(key);
            else next.set(key, value);
            return next;
        }, { replace: true });
    }, [setSearchParams]);

    const setSortBy = (val: string) => updateParam("sortBy", val);
    const setSortDir = (val: "asc" | "desc") => updateParam("sortDir", val);
    const setCurrentPage = (val: number | ((prev: number) => number)) => {
        const next = typeof val === "function" ? val(currentPage) : val;
        updateParam("page", next === 1 ? null : next.toString());
    };
    const setMinConversions = (val: number) => updateParam("minConv", val === 0 ? null : val.toString());
    const setMinInvestment = (val: number) => updateParam("minInv", val === 0 ? null : val.toString());
    const setViewMode = (val: "list" | "grid") => updateParam("view", val === "list" ? null : val);
    const setOnlyActive = (val: boolean) => updateParam("onlyActive", val ? null : "false");
    const setCreativeType = (val: string) => updateParam("type", val === "all" ? null : val);`);
    } else if (inStates && lines[i].includes('const itemsPerPage = 100;')) {
        inStates = false;
        statesDone = true;
    } else if (!inStates) {
        // Drop the `    // Sort and pagination` comment line if it's right before sortBy
        if (lines[i].includes('// Sort and pagination') && lines[i + 1] && lines[i + 1].includes('setSortBy')) {
            // skip
        } else {
            outLines.push(lines[i]);
        }
    }
}
lines = outLines;
outLines = [];

// 3. Table UI Replacement
let inTable = false;
let tableDone = false;

for (let i = 0; i < lines.length; i++) {
    if (!tableDone && lines[i].includes('<CardHeader className="flex flex-row items-center justify-between pb-4">')) {
        inTable = true;
        outLines.push(`                <CardHeader className="flex flex-row items-center justify-between pb-4">
                    <CardTitle>Detalhamento por Criativo</CardTitle>
                </CardHeader>
                <CardContent>
                    <CreativeTable 
                        data={aggregatedData}
                        isLoading={isLoading}
                        avgCPL={kpis.avgCPL}
                        sortBy={sortBy}
                        sortDir={sortDir}
                        onSort={toggleSort}
                        minConversions={minConversions}
                        setMinConversions={setMinConversions}
                        minInvestment={minInvestment}
                        setMinInvestment={setMinInvestment}
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        currentPage={currentPage}
                        setCurrentPage={setCurrentPage}
                        itemsPerPage={itemsPerPage}
                        onOpenInsights={openInsightsModal}
                        renderAnalysisHover={(row, onOpen) => <CreativeAnalysisHover row={row} onOpenInsights={onOpen} />}
                    />
                </CardContent>
            </Card>`);
    } else if (inTable && lines[i].includes('{/* Insights Modal */}')) {
        inTable = false;
        tableDone = true;
        outLines.push(lines[i]); // include this line
    } else if (!inTable) {
        outLines.push(lines[i]);
    }
}

fs.writeFileSync('src/pages/Creatives.tsx', outLines.join('\n'));
console.log("Refactoring complete with line-based matching.");
