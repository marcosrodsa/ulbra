import fs from 'fs';

let content = fs.readFileSync('src/pages/Creatives.tsx', 'utf-8');

// 1. Imports Update
content = content.replace(
    'import { CplEvolutionChart } from "@/components/performance/PerformanceCharts";',
    'import { useSearchParams } from "react-router-dom";\nimport { CplEvolutionChart } from "@/components/performance/PerformanceCharts";'
);
content = content.replace(
    'import { CplSparkline } from "@/components/creatives/CplSparkline";',
    'import { CreativeTable } from "@/components/creatives/CreativeTable";\nimport { CplSparkline } from "@/components/creatives/CplSparkline";'
);

// 2. States Update (Around line 238)
const stateOld = `    // Sort and pagination
    const [sortBy, setSortBy] = React.useState<string>("status");
    const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");
    const [currentPage, setCurrentPage] = React.useState(1);
    const [minConversions, setMinConversions] = React.useState<number>(0);
    const [minInvestment, setMinInvestment] = React.useState<number>(0);
    const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
    const [onlyActive, setOnlyActive] = React.useState(true);
    const [creativeType, setCreativeType] = React.useState<string>("all");
    const itemsPerPage = 100;`;

const stateNew = `    // Sort and pagination from URL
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
    const setCreativeType = (val: string) => updateParam("type", val === "all" ? null : val);`;

content = content.replace(stateOld, stateNew);

// 3. Table UI Replacement
// We need to replace everything from <CardHeader className="flex flex-row items-center justify-between pb-4">
// down to {totalPages > 1 && ...} Pagination block end.
// First, find the starting index:
const tableStartStr = `<CardHeader className="flex flex-row items-center justify-between pb-4">
                    <CardTitle>Detalhamento por Criativo</CardTitle>`;

const paginationEndStr = `</CardContent>
            </Card>

            {/* Insights Modal */}`;

const startIndex = content.indexOf('<CardHeader className="flex flex-row items-center justify-between pb-4">');
const endIndex = content.indexOf(paginationEndStr);

if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find table boundaries.");
    process.exit(1);
}

const replacementJSX = `<CardHeader className="flex flex-row items-center justify-between pb-4">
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
            </Card>

            {/* Insights Modal */}`;

content = content.substring(0, startIndex) + replacementJSX + content.substring(endIndex + paginationEndStr.length);

fs.writeFileSync('src/pages/Creatives.tsx', content);
console.log("Refactoring complete.");
