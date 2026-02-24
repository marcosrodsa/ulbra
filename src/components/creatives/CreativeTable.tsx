/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { ExternalLink, Eye, Image, User, LayoutGrid, Users, DollarSign, ArrowUpDown, ArrowUp, ArrowDown, Sparkles, AlertTriangle, Info } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CplSparkline } from "./CplSparkline";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

// Assuming CreativeRow type is exported from somewhere, we'll define a simplified version here or copy it
export interface CreativeRow {
    ad_id: string;
    ad_name: string | null;
    campaign_id: string | null;
    data_referencia: string;
    campaign_name: string;
    unidade: string;
    curso: string;
    investimento: number;
    impressoes: number;
    cliques: number;
    conversoes: number;
    ctr: number;
    cpl: number | null;
    creative_type?: string | null;
    title: string | null;
    body: string | null;
    image_url?: string | null;
    thumbnail_url?: string;
    preview_shareable_link?: string | null;
    effective_status: string | null;
    status?: string;
    has_assets: boolean;
    has_insights: boolean;
    reach?: number | null;
    frequency?: number | null;
    hook_rate?: number | null;
    hold_rate?: number | null;
    dailyHistory?: { date: string; cpl: number | null; conversions: number; investimento: number; impressoes: number }[];
    healthScore?: {
        score: number;
        pillars: any;
        action: string;
        color: string;
    };
    computedStatus?: string;
}

interface CreativeTableProps {
    data: CreativeRow[];
    isLoading: boolean;
    avgCPL: number | null;
    // Paginator and Sort state passed from parent or handled here. Let's pass them to keep it controlled.
    sortBy: string;
    sortDir: "asc" | "desc";
    onSort: (column: string) => void;
    minConversions: number;
    setMinConversions: (val: number) => void;
    minInvestment: number;
    setMinInvestment: (val: number) => void;
    viewMode: "list" | "grid";
    setViewMode: (mode: "list" | "grid") => void;
    currentPage: number;
    setCurrentPage: (page: number | ((prev: number) => number)) => void;
    itemsPerPage: number;
    onOpenInsights: (row: CreativeRow) => void;
    renderAnalysisHover: (row: CreativeRow, onOpenInsights: () => void) => React.ReactNode;
}

const brl = (v: number | null) => {
    if (v === null || v === undefined) return "-";
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
};

const pct = (v: number | null) => {
    if (v === null || v === undefined) return "-";
    return `${v.toFixed(2)}%`;
};

export function CreativeTable({
    data,
    isLoading,
    avgCPL,
    sortBy,
    sortDir,
    onSort,
    minConversions,
    setMinConversions,
    minInvestment,
    setMinInvestment,
    viewMode,
    setViewMode,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    onOpenInsights,
    renderAnalysisHover
}: CreativeTableProps) {

    const totalPages = Math.ceil(data.length / itemsPerPage);
    const paginatedData = React.useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return data.slice(start, start + itemsPerPage);
    }, [data, currentPage, itemsPerPage]);

    const getSortIcon = (column: string) => {
        if (sortBy !== column) return <ArrowUpDown className="h-3.5 w-3.5 ml-1 text-muted-foreground" />;
        return sortDir === "asc" ? <ArrowUp className="h-3.5 w-3.5 ml-1" /> : <ArrowDown className="h-3.5 w-3.5 ml-1" />;
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="relative">
                                        <Users className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                        <Input
                                            type="number"
                                            placeholder="Mín. Leads"
                                            value={minConversions || ""}
                                            onChange={(e) => setMinConversions(Number(e.target.value))}
                                            className="h-8 w-32 pl-8 text-xs"
                                        />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>Filtrar por número mínimo de conversões</TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="relative">
                                        <DollarSign className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                        <Input
                                            type="number"
                                            placeholder="Mín. Invest."
                                            value={minInvestment || ""}
                                            onChange={(e) => setMinInvestment(Number(e.target.value))}
                                            className="h-8 w-32 pl-8 text-xs"
                                        />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>Filtrar por investimento mínimo</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                </div>
                <div className="flex items-center gap-1 border rounded-md p-1 bg-muted/50">
                    <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setViewMode("list")}>
                        <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button variant={viewMode === "grid" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setViewMode("grid")}>
                        <Image className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="rounded-md border">
                <TooltipProvider delayDuration={200}>
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent text-[13px]">
                                <TableHead className="w-[140px] cursor-pointer px-1.5 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("campaign_name")}>
                                    <span className="flex items-center text-[10px] xl:text-[13px] tracking-tighter">Campanha {getSortIcon("campaign_name")}</span>
                                </TableHead>

                                <TableHead className="w-[160px] cursor-pointer px-1.5 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("ad_name")}>
                                    <span className="flex items-center text-[10px] xl:text-[13px] tracking-tighter">Criativo {getSortIcon("ad_name")}</span>
                                </TableHead>

                                <TableHead className="w-[80px] cursor-pointer px-1.5 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("unidade")}>
                                    <span className="flex items-center text-[10px] xl:text-[13px] tracking-tighter">Unidade {getSortIcon("unidade")}</span>
                                </TableHead>

                                <TableHead className="text-right w-[60px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("ctr")}>
                                    <span className="flex items-center justify-end text-[11px] xl:text-[13px] tracking-tighter">CTR {getSortIcon("ctr")}</span>
                                </TableHead>

                                <TableHead className="text-right w-[70px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("cpm")}>
                                    <span className="flex items-center justify-end text-[11px] xl:text-[13px] tracking-tighter">CPM {getSortIcon("cpm")}</span>
                                </TableHead>

                                <TableHead className="text-right w-[70px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("cpl")}>
                                    <span className="flex items-center justify-end text-[11px] xl:text-[13px] tracking-tighter">CPL {getSortIcon("cpl")}</span>
                                </TableHead>

                                <TableHead className="text-right w-[60px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("conversoes")}>
                                    <span className="flex items-center justify-end text-[11px] xl:text-[13px] tracking-tighter">Conv. {getSortIcon("conversoes")}</span>
                                </TableHead>

                                <TableHead className="text-right w-[65px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("reach")}>
                                    <div className="flex flex-col items-end group">
                                        <span className="flex items-center text-[10px] xl:text-[12px] tracking-tighter">Reach/Freq {getSortIcon("reach")}</span>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span className="text-[9px] text-muted-foreground border-b border-dotted cursor-help">Alcance/Saturação</span>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="max-w-[200px] text-[11px] text-left">
                                                <p><strong>Reach (Alcance):</strong> Número de contas únc. que viram o anúncio.</p>
                                                <p className="mt-1"><strong>Freq (Frequência):</strong> Média de vezes que cada pessoa viu. Alta freq = Saturação.</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </TableHead>

                                <TableHead className="text-right w-[65px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("hook_rate")}>
                                    <div className="flex flex-col items-end group">
                                        <span className="flex items-center text-[10px] xl:text-[12px] tracking-tighter">Hook % {getSortIcon("hook_rate")}</span>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span className="text-[9px] text-muted-foreground border-b border-dotted cursor-help">Parada do Dedo</span>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="max-w-[200px] text-[11px] text-left">
                                                <p><strong>Vídeo:</strong> % que viu 3s (3s/Imp).</p>
                                                <p className="mt-1"><strong>Imagem:</strong> CTR Todos (Impacto).</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </TableHead>

                                <TableHead className="text-right w-[65px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("hold_rate")}>
                                    <div className="flex flex-col items-end group">
                                        <span className="flex items-center text-[10px] xl:text-[12px] tracking-tighter">Hold % {getSortIcon("hold_rate")}</span>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span className="text-[9px] text-muted-foreground border-b border-dotted cursor-help">Retenção</span>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="max-w-[220px] text-[11px] text-left">
                                                <p><strong>Vídeo:</strong> % ThruPlay (ThruPlay/3s).</p>
                                                <p className="text-[10px] opacity-80 pl-2">ThruPlay: Vídeos assistidos por 15s ou até o fim.</p>
                                                <p className="mt-1"><strong>Imagem:</strong> Qualidade (Link/Todos).</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </TableHead>

                                <TableHead className="text-right w-[70px] cursor-pointer px-1 py-1.5 hover:bg-muted/50 transition-colors" onClick={() => onSort("investimento")}>
                                    <span className="flex items-center justify-end text-[10px] xl:text-[13px] tracking-tighter">Invest. {getSortIcon("investimento")}</span>
                                </TableHead>

                                <TableHead className="w-[75px] px-1 py-1.5 text-center text-[10px] xl:text-[13px] tracking-tighter">Histórico CPL</TableHead>

                                <TableHead className="text-center w-[100px] cursor-pointer px-1 py-2 hover:bg-muted/50 transition-colors" onClick={() => onSort("status")}>
                                    <div className="flex items-center justify-center gap-1">
                                        <span className="text-[13px]">Saúde Senior {getSortIcon("status")}</span>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Info className="h-3 w-3 text-muted-foreground cursor-help shrink-0" onClick={e => e.stopPropagation()} />
                                            </TooltipTrigger>
                                            <TooltipContent side="bottom" className="w-[280px] p-4 space-y-4 shadow-2xl border-border/50 bg-popover text-popover-foreground z-50">
                                                <div className="space-y-1.5">
                                                    <p className="text-[11px] font-bold uppercase tracking-widest text-primary">Algoritmo de Decisão Senior</p>
                                                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                                                        Cálculo do Score Final (0-100) baseado no peso estatístico de 4 pilares fundamentais:
                                                    </p>
                                                </div>

                                                <div className="space-y-3 pt-1">
                                                    {/* Eficiência */}
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between items-center text-[10px] font-bold">
                                                            <span>EFICIÊNCIA</span>
                                                            <span className="text-primary">35%</span>
                                                        </div>
                                                        <div className="h-1 w-full bg-muted rounded-full">
                                                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '35%' }} />
                                                        </div>
                                                    </div>

                                                    {/* Momentum / Atenção */}
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between items-center text-[10px] font-bold">
                                                            <span>ATENÇÃO/RET. 🖼️🎬</span>
                                                            <span className="text-primary">30%</span>
                                                        </div>
                                                        <div className="h-1 w-full bg-muted rounded-full">
                                                            <div className="h-full bg-blue-500 rounded-full" style={{ width: '30%' }} />
                                                        </div>
                                                    </div>

                                                    {/* Frequência */}
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between items-center text-[10px] font-bold">
                                                            <span>FREQUÊNCIA/FADIGA</span>
                                                            <span className="text-primary">20%</span>
                                                        </div>
                                                        <div className="h-1 w-full bg-muted rounded-full">
                                                            <div className="h-full bg-purple-500 rounded-full" style={{ width: '20%' }} />
                                                        </div>
                                                    </div>

                                                    {/* Volume */}
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between items-center text-[10px] font-bold">
                                                            <span>VOLUME (VALIDAÇÃO)</span>
                                                            <span className="text-primary">15%</span>
                                                        </div>
                                                        <div className="h-1 w-full bg-muted rounded-full">
                                                            <div className="h-full bg-amber-500 rounded-full" style={{ width: '15%' }} />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="pt-3 border-t">
                                                    <p className="text-[9px] font-mono text-muted-foreground leading-tight italic">
                                                        Fórmula: Σ (PilarScore * Peso) = Score Final
                                                    </p>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </TableHead>

                                <TableHead className="w-[50px] text-center px-1 py-2 text-[12px]" onClick={() => onSort("effective_status")}>Status</TableHead>
                                <TableHead className="w-[30px] text-center px-1 py-2 text-[12px]">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span className="flex items-center justify-center cursor-help">
                                                    IA
                                                    <Info className="h-2.5 w-2.5 ml-0.5 text-muted-foreground" />
                                                </span>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="text-[11px]">
                                                IA já analisou este criativo (ícone de brilho)
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        {isLoading ? (
                            <TableSkeleton columns={15} rows={5} />
                        ) : (
                            <TableBody className="text-[12px] xl:text-[13px]">
                                {paginatedData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={15} className="h-24 text-center">
                                            Nenhum criativo encontrado.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    paginatedData.map((row) => (
                                        <TableRow key={row.ad_id} className="group hover:bg-muted/50 text-[13px]">
                                            <TableCell className="px-1 py-1.5 max-w-[130px]">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className="text-foreground truncate cursor-help text-[11px] xl:text-[12px]" title={row.campaign_name}>
                                                                {row.campaign_name}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="right" className="max-w-[300px] text-[11px]">
                                                            {row.campaign_name}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </TableCell>

                                            <TableCell className="px-1 py-1.5 max-w-[160px]">
                                                <div className="flex gap-1.5 min-w-0 items-center">
                                                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-muted group/image">
                                                        {row.thumbnail_url || row.image_url ? (
                                                            <HoverCard>
                                                                <HoverCardTrigger asChild>
                                                                    <div className="h-full w-full cursor-pointer">
                                                                        <img
                                                                            src={row.thumbnail_url || row.image_url}
                                                                            alt={row.ad_name || ""}
                                                                            className="h-full w-full object-cover transition-transform duration-300 group-hover/image:scale-110"
                                                                            loading="lazy"
                                                                        />
                                                                    </div>
                                                                </HoverCardTrigger>
                                                                <HoverCardContent className="w-[320px] p-0 overflow-hidden" side="right" align="center">
                                                                    <img
                                                                        src={row.thumbnail_url || row.image_url}
                                                                        alt={row.ad_name || ""}
                                                                        className="w-full h-auto object-cover"
                                                                        loading="lazy"
                                                                    />
                                                                </HoverCardContent>
                                                            </HoverCard>
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center bg-secondary">
                                                                <Image className="h-4 w-4" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <a
                                                                    href={row.preview_shareable_link || row.image_url || `https://www.facebook.com/ads/library/?id=${row.ad_id}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-help"
                                                                >
                                                                    <span className="truncate text-[11px] xl:text-[12px]">{row.ad_name || "Sem Nome"}</span>
                                                                    <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                                                                </a>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="top" className="text-[10px] font-mono">
                                                                ID: {row.ad_id}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                        <div className="flex items-center gap-1">
                                                            <Badge variant="outline" className="px-1 py-0 h-4 text-[9px] border-primary/20 text-muted-foreground line-clamp-1 truncate">
                                                                {row.creative_type || "Anúncio"}
                                                            </Badge>
                                                            {row.has_insights && (
                                                                <span className="text-[9px] text-purple-600 font-medium flex items-center gap-0.5">
                                                                    <Sparkles className="h-2 w-2" /> IA
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-1 py-1.5 text-muted-foreground max-w-[80px]">
                                                <div className="flex flex-col min-w-0" title={`${row.unidade} - ${row.curso}`}>
                                                    <div className="font-medium text-foreground leading-tight text-[11px] xl:text-[12px] truncate">{row.unidade}</div>
                                                    <div className="text-[10px] leading-tight opacity-80 truncate">{row.curso}</div>
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <div className={cn("font-medium font-mono text-[11px] xl:text-[12px]", (row.ctr || 0) > 0.015 ? "text-emerald-600" : "")}>
                                                    {pct(row.ctr)}
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <div className="font-medium font-mono text-[11px] xl:text-[12px] text-muted-foreground">
                                                    {brl((row.investimento / (row.impressoes || 1)) * 1000)}
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <div className={cn(
                                                    "font-medium font-mono text-[11px] xl:text-[12px]",
                                                    !row.cpl ? "text-muted-foreground" :
                                                        avgCPL && row.cpl <= avgCPL ? "text-emerald-600" :
                                                            avgCPL && row.cpl <= avgCPL * 1.3 ? "text-amber-500" :
                                                                "text-red-600"
                                                )}>
                                                    {brl(row.cpl)}
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <div className="font-medium font-mono text-[11px] xl:text-[12px]">{row.conversoes}</div>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <div className="flex flex-col items-end">
                                                    <span className="font-mono text-[10px] xl:text-[11px] font-medium">{row.reach?.toLocaleString() || "-"}</span>
                                                    <Badge variant="outline" className="px-1 py-0 h-3 text-[9px] border-slate-200 text-slate-500">
                                                        {row.frequency?.toFixed(2) || "1.00"}x
                                                    </Badge>
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 text-right">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className={cn(
                                                                "font-mono text-[10px] xl:text-[11px] font-bold cursor-help border-b border-dotted transition-colors",
                                                                !row.hook_rate ? "text-muted-foreground" :
                                                                    ((row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ?
                                                                        (row.hook_rate > 25 ? "text-emerald-500" : row.hook_rate >= 15 ? "text-amber-600" : "text-red-500") :
                                                                        (row.hook_rate > 1.0 ? "text-emerald-500" : row.hook_rate >= 0.5 ? "text-amber-600" : "text-red-500"))
                                                            )}>
                                                                {(row.hook_rate !== null && row.hook_rate !== undefined) ? `${row.hook_rate}%` : "-"}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="p-0 overflow-hidden border border-border shadow-xl">
                                                            <div className="bg-popover text-popover-foreground w-[220px]">
                                                                <div className="p-3 border-b border-border/50">
                                                                    <p className="font-bold text-[12px]">Hook {(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "Vídeo" : "Imagem"} (Meta {(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "30" : "1.0"}%)</p>
                                                                </div>
                                                                <div className="p-2 space-y-1 bg-muted/20">
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "< 15%" : "< 0.5%"}</span>
                                                                        <span className="text-[11px] font-black text-rose-500">0-50 pts</span>
                                                                    </div>
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "15% - 25%" : "0.5% - 1.0%"}</span>
                                                                        <span className="text-[11px] font-black text-amber-600">50-80 pts</span>
                                                                    </div>
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "> 25%" : "> 1.0%"}</span>
                                                                        <span className="text-[11px] font-black text-emerald-500">80-100 pts</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </TableCell>

                                            <TableCell className="px-1 py-2 text-right">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className={cn(
                                                                "font-mono text-[10px] xl:text-[11px] font-bold cursor-help border-b border-dotted transition-colors",
                                                                !row.hold_rate ? "text-muted-foreground" :
                                                                    ((row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ?
                                                                        (row.hold_rate > 30 ? "text-emerald-500" : row.hold_rate >= 20 ? "text-amber-600" : "text-red-500") :
                                                                        (row.hold_rate > 85 ? "text-emerald-500" : row.hold_rate >= 60 ? "text-amber-600" : "text-red-500"))
                                                            )}>
                                                                {(row.hold_rate !== null && row.hold_rate !== undefined) ? `${row.hold_rate}%` : "-"}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="p-0 overflow-hidden border border-border shadow-xl">
                                                            <div className="bg-popover text-popover-foreground w-[220px]">
                                                                <div className="p-3 border-b border-border/50">
                                                                    <p className="font-bold text-[12px]">Hold {(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "Vídeo" : "Imagem"} (Meta {(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "40" : "85"}%)</p>
                                                                </div>
                                                                <div className="p-2 space-y-1 bg-muted/20">
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "< 20%" : "< 60%"}</span>
                                                                        <span className="text-[11px] font-black text-rose-500">0-50 pts</span>
                                                                    </div>
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "20% - 30%" : "60% - 85%"}</span>
                                                                        <span className="text-[11px] font-black text-amber-600">50-80 pts</span>
                                                                    </div>
                                                                    <div className="flex justify-between items-center px-2 py-1.5 rounded-sm hover:bg-muted transition-colors">
                                                                        <span className="text-[11px] text-muted-foreground font-medium">{(row.creative_type?.toUpperCase().includes("VIDEO") || row.creative_type?.toUpperCase().includes("VÍDEO")) ? "> 30%" : "> 85%"}</span>
                                                                        <span className="text-[11px] font-black text-emerald-500">80-100 pts</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 text-right text-muted-foreground font-mono text-[10px] xl:text-[11px] whitespace-nowrap">
                                                {brl(row.investimento)}
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 w-[75px] xl:w-[90px]">
                                                <CplSparkline
                                                    data={row.dailyHistory || []}
                                                    avgCpl={avgCPL || 0}
                                                    width={60}
                                                    height={28}
                                                />
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 text-center">
                                                <HoverCard openDelay={200} closeDelay={100}>
                                                    <HoverCardTrigger asChild>
                                                        <div className="flex flex-col items-center gap-1.5 cursor-help group">
                                                            <div className="relative flex items-center justify-center">
                                                                <svg className="w-8 h-8 xl:w-10 xl:h-10 transform -rotate-90">
                                                                    <circle
                                                                        cx="20" cy="20" r="16"
                                                                        stroke="currentColor"
                                                                        strokeWidth="3.5"
                                                                        fill="transparent"
                                                                        className="text-muted/20"
                                                                        style={{ transform: 'scale(0.8)', transformOrigin: 'center' }}
                                                                    />
                                                                    <circle
                                                                        cx="20" cy="20" r="16"
                                                                        stroke="currentColor"
                                                                        strokeWidth="3.5"
                                                                        strokeDasharray={100}
                                                                        strokeDashoffset={100 - (row.healthScore?.score || 0)}
                                                                        strokeLinecap="round"
                                                                        fill="transparent"
                                                                        className={cn(
                                                                            "transition-all duration-1000",
                                                                            row.healthScore?.color === 'emerald' ? "text-emerald-500" :
                                                                                row.healthScore?.color === 'emerald-light' ? "text-emerald-400" :
                                                                                    row.healthScore?.color === 'amber' ? "text-amber-500" :
                                                                                        row.healthScore?.color === 'red' ? "text-red-500" : "text-blue-500"
                                                                        )}
                                                                        style={{ transform: 'scale(0.8)', transformOrigin: 'center' }}
                                                                    />
                                                                </svg>
                                                                <span className="absolute text-[9px] xl:text-[10px] font-bold">{row.healthScore?.score}</span>
                                                            </div>
                                                            <Badge className={cn(
                                                                "text-[8px] xl:text-[9px] px-1 py-0 min-w-[60px] xl:min-w-[70px] justify-center uppercase font-black tracking-tighter shadow-sm",
                                                                row.healthScore?.color === 'emerald' ? "bg-emerald-600 text-white" :
                                                                    row.healthScore?.color === 'emerald-light' ? "bg-emerald-500/80 text-white" :
                                                                        row.healthScore?.color === 'amber' ? "bg-amber-500 text-white" :
                                                                            row.healthScore?.color === 'red' ? "bg-red-600 text-white" : "bg-blue-600 text-white"
                                                            )}>
                                                                {row.healthScore?.action}
                                                            </Badge>
                                                        </div>
                                                    </HoverCardTrigger>
                                                    <HoverCardContent side="left" className="w-[300px] p-4 space-y-4 shadow-2xl border-border/50 bg-popover text-popover-foreground z-50">
                                                        <div className="space-y-1.5">
                                                            <div className="flex justify-between items-baseline border-b border-dotted pb-1">
                                                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Pilar de Saúde</p>
                                                                <span className="text-sm font-bold">{row.healthScore?.score}/100</span>
                                                            </div>
                                                            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full transition-all ${row.healthScore?.score >= 80 ? 'bg-emerald-500' : row.healthScore?.score >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                                                    style={{ width: `${row.healthScore?.score}%` }}
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="space-y-4 pt-1">
                                                            {/* Eficiência */}
                                                            <div className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-[10px] uppercase font-bold">
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <span className="cursor-help border-b border-transparent hover:border-muted-foreground transition-colors">
                                                                                    Eficiência ({brl(row.cpl)})
                                                                                </span>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent side="right" className="max-w-[200px] text-[11px]">
                                                                                CPL {brl(row.cpl)} é {row.cpl && avgCPL && row.cpl < avgCPL ? "elite" : "acima da média"}
                                                                                {row.cpl && avgCPL ? ` (${((row.cpl / avgCPL - 1) * 100).toFixed(0)}% vs média ${brl(avgCPL)})` : ""}.
                                                                                {row.healthScore?.pillars?.efficiency === 100 ? " Nota Máxima." : ""}
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                    <span>{row.healthScore?.pillars?.efficiency || 0}%</span>
                                                                </div>
                                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${row.healthScore?.pillars?.efficiency || 0}%` }} />
                                                                </div>
                                                            </div>

                                                            {/* Atenção/Ret */}
                                                            <div className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-[10px] uppercase font-bold">
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <span className="cursor-help border-b border-transparent hover:border-muted-foreground transition-colors flex items-center gap-1">
                                                                                    Atenção/Ret. 🖼️
                                                                                </span>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent side="right" className="max-w-[220px] text-[11px]">
                                                                                Hook {row.hook_rate?.toFixed(2)}% | Hold {row.hold_rate?.toFixed(1)}%.
                                                                                {row.hook_rate && row.hook_rate < (row.creative_type === "VIDEO" ? 0.25 : 0.01) ? " ⚠️ Criativo não para o scroll." : " Desempenho saudável."}
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                    <span>{row.healthScore?.pillars?.attention || row.healthScore?.pillars?.stability || 0}%</span>
                                                                </div>
                                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                                    <div className="h-full bg-blue-500 transition-all" style={{ width: `${row.healthScore?.pillars?.attention || row.healthScore?.pillars?.stability || 0}%` }} />
                                                                </div>
                                                            </div>

                                                            {/* Frequência */}
                                                            <div className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-[10px] uppercase font-bold">
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <span className="cursor-help border-b border-transparent hover:border-muted-foreground transition-colors">
                                                                                    Frequência ({row.frequency?.toFixed(2)}X)
                                                                                </span>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent side="right" className="max-w-[200px] text-[11px]">
                                                                                Frequência {row.frequency?.toFixed(2)}x — Saudável (Abaixo de 1.8x). Nota Máxima.
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                    <span>100%</span>
                                                                </div>
                                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                                    <div className="h-full bg-purple-500 transition-all" style={{ width: "100%" }} />
                                                                </div>
                                                            </div>

                                                            {/* Volume */}
                                                            <div className="space-y-1.5">
                                                                <div className="flex justify-between items-center text-[10px] uppercase font-bold">
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>
                                                                                <span className="cursor-help border-b border-transparent hover:border-muted-foreground transition-colors">
                                                                                    Volume ({row.conversoes} Conv.)
                                                                                </span>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent side="right" className="max-w-[200px] text-[11px]">
                                                                                {row.conversoes}/20 conversões — confiança {row.healthScore?.pillars?.volume >= 80 ? "alta" : row.healthScore?.pillars?.volume >= 40 ? "parcial" : "limitada"} ({row.healthScore?.pillars?.volume || 0}%)
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                    <span>{row.healthScore?.pillars?.volume || 0}%</span>
                                                                </div>
                                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                                    <div className="h-full bg-amber-500 transition-all" style={{ width: `${row.healthScore?.pillars?.volume || 0}%` }} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="pt-4 mt-2 border-t">
                                                            <p className="text-[11px] leading-relaxed text-slate-500 italic">
                                                                <strong>Nota do Especialista:</strong> {row.healthScore?.specialistNote}
                                                            </p>
                                                        </div>
                                                    </HoverCardContent>
                                                </HoverCard>
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 text-center">
                                                <div className="flex items-center justify-center">
                                                    <Switch
                                                        checked={row.effective_status === 'ACTIVE'}
                                                        className="data-[state=checked]:bg-blue-600 h-4 w-7 pointer-events-none scale-75"
                                                    />
                                                </div>
                                            </TableCell>

                                            <TableCell className="px-0.5 py-1.5 text-center">
                                                {renderAnalysisHover(row, () => onOpenInsights(row))}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        )}
                    </Table>
                </TooltipProvider>
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                        Mostrando <strong>{(currentPage - 1) * itemsPerPage + 1}</strong>-<strong>{Math.min(currentPage * itemsPerPage, data.length)}</strong> de <strong>{data.length}</strong> criativos
                    </span>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            <span className="sr-only">Anterior</span>
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {currentPage} de {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            Próxima
                            <span className="sr-only">Próxima</span>
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
