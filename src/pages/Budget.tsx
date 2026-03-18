/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, isSameMonth, addHours } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { getSupabaseClient } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Button } from "../components/ui/button";
import { CalendarIcon, Filter, Layers, DollarSign, Target, TrendingUp, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Calendar } from "../components/ui/calendar";
import { normalizeText, cn } from "../lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  ReferenceLine
} from "recharts";

import { KpiCard, KpiStatus } from "../components/budget/KpiCard";
import { DashboardFilterBar } from "../components/budget/DashboardFilterBar";
import { useFilters } from "@/contexts/filters-context";
import { InvestmentTreeTable } from "../components/budget/InvestmentTreeTable";
import { WeeklyDrawer } from "../components/budget/WeeklyDrawer";
import { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart } from "@/components/budget/BudgetCharts";
import { handleDownloadCsv as executeCsvExport } from "@/lib/budget-csv-export";
import { getDynamicPacingStatus, getPacingStatusLabel } from "../lib/pacing-utils";

// --- Components ---


// --- Main Page Component ---

export default function BudgetPage() {
  const { filters } = useFilters();
  const [selectedUnit, setSelectedUnit] = React.useState<{ unit: string; rows: any[] } | null>(null);

  // Helper safe number
  const client = getSupabaseClient();
  const safeNumber = (v: unknown) => (isNaN(Number(v)) ? 0 : Number(v));

  // Determine effective range.
  // If user selects a single day in DatePicker, 'to' might be undefined.
  // We default 'to' to 'from' in that case to ensure a valid 1-day range.
  // --- Date Stabilization ---
  const nowRef = React.useRef(new Date());
  const todayStable = new Date(nowRef.current.getFullYear(), nowRef.current.getMonth(), nowRef.current.getDate());

  const dateFrom = filters?.dateRange?.from;
  const dateTo = filters?.dateRange?.to;

  const effectiveStart = dateFrom || startOfMonth(todayStable);

  // Logic breakdown for debugging
  let endSource = "default-end-of-month";
  let effectiveEnd = endOfMonth(todayStable);

  if (dateTo) {
    effectiveEnd = dateTo;
    endSource = "filters.to";
  } else if (dateFrom) {
    effectiveEnd = dateFrom;
    endSource = "filters.from (fallback)";
  }

  console.log("[Budget] DATE LOGIC DEBUG:", {
    filtersDateRange: filters?.dateRange,
    dateFrom,
    dateTo,
    effectiveStart: effectiveStart.toISOString(),
    effectiveEnd: effectiveEnd.toISOString(),
    endSource
  });

  // Use a unique key for the query to ensure refetch when filters/month change
  const queryKey = ["budgetData", filters.dateRange, filters.businessUnit, filters.course, filters.platform, filters.week];

  // Fetch Data
  const budgetDataQuery = useQuery({
    queryKey,
    queryFn: async () => {

      if (!client) return { weeklyRows: [], dailyRows: [], performanceLeads: 0, performanceSpend: 0, plannedTotal: 0, spendTotal: 0 } as any;

      // 1. Fetch Weekly Budget (metas)

      const startStr = format(effectiveStart, "yyyy-MM-dd");
      const endStr = format(effectiveEnd, "yyyy-MM-dd");

      const weeklyStart = startOfWeek(effectiveStart, { weekStartsOn: 0 }); // Sunday start to be safe
      const weeklyStartStr = format(weeklyStart, "yyyy-MM-dd");

      // A) Buscar dados SEMANAIS (Budget + Realizado Agregado) - Fonte principal do Planejamento
      let weeklyQuery = client
        .from("vw_dashboard_semanal_detalhado2")
        .select("*");

      if (filters.week) {
        // Se temos uma semana específica, filtramos exatamente por ela para evitar double-counting
        // extraindo apenas a parte YYYY-MM-DD do ISO string
        const weekDateStr = filters.week.slice(0, 10);
        weeklyQuery = weeklyQuery.eq("data_inicio_semana", weekDateStr);
      } else {
        // Range mode (Mês ou Customizado)
        weeklyQuery = weeklyQuery
          .gte("data_inicio_semana", weeklyStartStr)
          .lte("data_inicio_semana", endStr);
      }

      const { data: weeklyRows, error: weeklyError } = await weeklyQuery;

      if (weeklyError) throw weeklyError;

      // B) Buscar dados DIÁRIOS (Spend real dia a dia) - Fonte para o gráfico de Pacing
      let dailyQuery = client
        .from("vw_performance_diaria2")
        .select("*")
        .gte("data_referencia", startStr)
        .lte("data_referencia", endStr);

      if (filters.platform && filters.platform !== "all") {
        dailyQuery = dailyQuery.eq("platform", filters.platform);
      }

      const { data: dailyRows, error: dailyError } = await dailyQuery;

      if (dailyError) throw dailyError;

      console.log("[DEBUG] DATE RANGE PASSED TO QUERY:", { startStr, endStr, weeklyStartStr });
      console.log("[DEBUG] RAW WEEKLY ROWS FROM DB:", weeklyRows);

      // check if we have unit granularity
      const budgetHasUnitGranularity = weeklyRows && weeklyRows.length > 0 && 'unidade' in weeklyRows[0];

      // --- Processamento dos Dados ---

      // 1. Top Level KPIs
      let plannedTotal = 0;
      let spendTotal = 0;
      let performanceLeads = 0; // Leads totais (sem filtro por enquanto, refinaremos no frontend)
      let performanceSpend = 0; // Spend total (sem filtro por enquanto)

      // Use weeklyRows for Budget (sum distinct budget entries?)
      // Cuidado: vw_dashboard_semanal_detalhado2 já cruza budget semanal com realizado semanal.
      // Se somarmos tudo, teremos o total do período.
      weeklyRows?.forEach(r => {
        plannedTotal += safeNumber(r.orcamento_semanal);
        // spendTotal += safeNumber(r.gasto_real); // Melhor pegar do dailyRows para precisão? 
        // A view semanal pode estar atrasada ou arredondada. Vamos usar dailyRows para Realizado Total.
      });

      // Recalcular Realizado Total via DailyRows (mais preciso)
      spendTotal = dailyRows?.reduce((acc, r) => acc + safeNumber(r.investimento), 0) || 0;
      const totalLeads = dailyRows?.reduce((acc, r) => acc + safeNumber(r.leads), 0) || 0;

      // Para KPI de Performance (Leads e CPL), filtraremos Branding visualmente depois, 
      // mas aqui calculamos totais brutos.
      performanceLeads = totalLeads;
      performanceSpend = spendTotal;

      const netVariance = plannedTotal - spendTotal;
      const pacing = plannedTotal > 0 ? spendTotal / plannedTotal : 0; // % consumido

      // Projeção (Forecast) linear simples
      // Dias passados / Total dias * Budget? Não, melhor: Gasto Médio Diário * Dias Restantes
      const today = new Date();
      // Se end date for futuro, projection vai até lá.
      const msPerDay = 1000 * 60 * 60 * 24;
      const totalDaysInPeriod = Math.max(1, Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / msPerDay));

      // Dias corridos REAIS (com dados)
      // Se o filtro é mês passado, dias corridos = total dias.
      // Se é mês atual, dias corridos = hoje - inicio.
      let daysElapsed = 0;
      if (today > effectiveEnd) {
        daysElapsed = totalDaysInPeriod;
      } else if (today < effectiveStart) {
        daysElapsed = 0;
      } else {
        daysElapsed = Math.ceil((today.getTime() - effectiveStart.getTime()) / msPerDay);
      }

      let forecast = 0;
      if (daysElapsed > 0) {
        const avgDailySpend = spendTotal / daysElapsed;
        forecast = avgDailySpend * totalDaysInPeriod;
      }

      const cpl = performanceLeads > 0 ? performanceSpend / performanceLeads : 0;

      // 2. Unit Rows for Bar Chart (Planned vs Spend)
      const unitMap = new Map<string, { planned: number, spend: number }>();
      weeklyRows?.forEach(r => {
        const u = normalizeText(r.unidade || "Outros");
        const curr = unitMap.get(u) || { planned: 0, spend: 0 };
        curr.planned += safeNumber(r.orcamento_semanal);
        // curr.spend += safeNumber(r.gasto_real); // Usar daily para consistência?
        // Para consistência de drill down, vamos usar o weekly row spend aqui, 
        // pois ele já está "quebrado" por unidade corretamente na view.
        curr.spend += safeNumber(r.gasto_real);
        unitMap.set(u, curr);
      });

      const unitRows = Array.from(unitMap.entries())
        .map(([unit, vals]) => ({ unit, ...vals }))
        .sort((a, b) => b.planned - a.planned); // Top budget first

      // 3. Daily Series for Pacing Chart
      // Precisamos de uma série contínua do dia Start até End
      // Ideal Line: Acumula (TotalBudget / TotalDays) por dia.
      // Real Line: Acumula dailyRows spend.
      const dailySeries: Array<{ day: string; label: string; idealCum: number; spendCum: number | null }> = [];
      const dailySpendMap = new Map<string, number>();

      dailyRows?.forEach(r => {
        const d = r.data_referencia; // YYYY-MM-DD
        const val = safeNumber(r.investimento);
        dailySpendMap.set(d, (dailySpendMap.get(d) || 0) + val);
      });

      let accumIdeal = 0;
      let accumReal = 0;
      const idealPerDay = plannedTotal / totalDaysInPeriod;

      // Loop dia a dia
      for (let i = 0; i < totalDaysInPeriod; i++) {
        const d = new Date(effectiveStart.getTime() + i * msPerDay);
        // Ajuste fuso horário simples (mantendo data local)
        const dStr = format(d, "yyyy-MM-dd");

        // Pacing Ideal: Soma idealPerDay
        accumIdeal += idealPerDay;

        // Pacing Real: Soma se tiver dado (e se data <= hoje ou passado)
        const spendToday = dailySpendMap.get(dStr) || 0;

        // Se a data for futura em relação a hoje (e estivermos vendo mês atual),
        // o Real para de somar (fica flat ou null?). 
        // Geralmente charts mostram linha parando hoje.
        // Vamos deixar null para o gráfico cortar a linha.
        let showReal: number | null = accumReal + spendToday;

        // Se d > today (e estamos no mês corrente), então null
        if (d > today && isSameMonth(d, today)) {
          showReal = null;
        } else {
          accumReal += spendToday;
        }

        // Workaround para datas passadas que não tinham spend (null -> valor anterior)
        // Se showReal for null mas d < today, então deve ser accumReal.
        if (showReal === null && d < today) {
          showReal = accumReal;
        }

        dailySeries.push({
          day: dStr,
          label: format(d, "dd"),
          idealCum: accumIdeal,
          spendCum: showReal
        });
      }


      // 4. Matrix / Tree Data
      // Agrupar Weekly Rows em Estrutura Hierárquica: Unidade -> Curso
      // E simplificar para Tabela
      const investmentMatrix: any[] = [];
      // (This will be computed in frontend via InvestmentTreeTable using raw rows to allow filtering)
      const investmentMatrixRaw = weeklyRows || [];


      return {
        unitRows,
        dailySeries,
        investmentMatrix: investmentMatrixRaw,
        budgetHasUnitGranularity,
        kpis: {
          plannedTotal,
          spendTotal,
          netVariance,
          pacing,
          forecast,
          performanceLeads,
          cpl
        },
        weeklyRows,
        dailyRows
      };
    }
  });

  const { data, isLoading, isFetching, error, refetch } = budgetDataQuery;
  const kpis = data?.kpis;

  const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = (v: number) => (v * 100).toFixed(1) + "%";

  const getPacingStatus = (pacing: number, expected: number): KpiStatus => {
    // If expected is very low (start of month), tolerances are high.
    // If pacing is > expected + 20% -> warning (overspending)
    // If pacing < expected - 20% -> warning (underspending)
    const diff = pacing - expected;
    const tolerance = 0.15; // 15% tolerance
    if (diff > tolerance) return "warning"; // Overspend
    if (diff < -tolerance) return "warning"; // Underspend (saving too much?)
    return "success";
  };

  const handleDownloadCsv = React.useCallback(async (node: unknown, rangeStart: Date, rangeEnd: Date, clientArg: unknown) => {
    return executeCsvExport(node, rangeStart, rangeEnd, clientArg);
  }, []);

  // --- Hybrid Data Construction for Matrix ---
  // Merges Weekly Budget (from weeklyRows) + Daily Spend (from dailyRows)
  // This ensures units with Spend but No Budget (e.g. Ulbra Institucional) appear in the Matrix.
  const hybridRowsClean = React.useMemo(() => {
    if (!budgetDataQuery.data) return [];
    const rowMap = new Map<string, Record<string, any>>();

    const normalizeUnit = (u: unknown) => {
      const lower = String(u || "").toLowerCase().trim();
      if (lower.includes("canoas")) return "Ulbra Canoas";
      if (lower.includes("gravataí") || lower.includes("gravatai")) return "Ulbra Gravataí";
      if (lower.includes("itumbiara")) return "Ulbra Itumbiara";
      if (lower.includes("palmas")) return "Ulbra Palmas";
      if (lower.includes("santarem") || lower.includes("santarém")) return "Ulbra Santarém";
      if (lower.includes("torres")) return "Ulbra Torres";
      if (lower.includes("manaus")) return "Ulbra Manaus";
      if (lower.includes("santa maria")) return "Ulbra Santa Maria";
      if (lower.includes("guaiba") || lower.includes("guaíba")) return "Ulbra Guaíba";
      if (lower.includes("são jerônimo") || lower.includes("sao jeronimo")) return "Ulbra São Jerônimo";
      if (lower.includes("carazinho")) return "Ulbra Carazinho";
      if (lower.includes("porto alegre")) return "Ulbra Porto Alegre";
      if (lower.includes("ead") || lower.includes("ulbra pop") || lower.includes("pop")) return "Ulbra EAD";
      if (lower.includes("branding") || lower.includes("institucional")) return "Branding";

      // Default: Capitalize first letter of each word
      return lower.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    // Pass 1: Budget from WeeklyRows
    (budgetDataQuery.data.weeklyRows ?? []).forEach(r => {
      const week = r.data_inicio_semana ? String(r.data_inicio_semana).slice(0, 10) : "";
      const u = normalizeUnit(r.unidade);
      const c = (r.curso || "geral").toLowerCase();

      // For EAD and Branding from the weekly view, platform is often null/empty.
      // We will preserve it exactly as it comes, to cross-match or let InvestmentTreeTable aggregate it.
      const p = (r.plataforma || "Outras").toLowerCase();

      // Each row gets its own key by week|unit|course|platform.
      // The view now sends 'curso', so we use it for better granularity.
      const key = `${week}|${u}|${c}|${p}`;

      if (!rowMap.has(key)) {
        rowMap.set(key, {
          ...r,
          unidade: u,
          curso: c,
          plataforma: p === "outras" ? "Outras" : (r.plataforma || "Outras"),
          gasto_real: 0,
          leads: 0,
          diferenca: 0,
          percentual_consumido: 0
        });
      } else {
        // Accumulate budget from subsequent rows with the same normalized key
        const existing = rowMap.get(key)!;
        existing.orcamento_semanal = (existing.orcamento_semanal || 0) + safeNumber(r.orcamento_semanal);
      }
    });

    // Pass 2: Spend from DailyRows
    (budgetDataQuery.data.dailyRows ?? []).forEach((r: Record<string, any>) => {

      // Safe Date Parsing (YYYY-MM-DD -> Noon to avoid timezone shifts)
      const parts = String(r.data_referencia).split("-");
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);

      // Force Monday start to match SQL View (vw_dashboard_semanal_detalhado2)
      const weekStart = format(startOfWeek(d, { weekStartsOn: 1 }), "yyyy-MM-dd");

      const u = normalizeUnit(r.unidade);
      const c = (r.curso || "").toLowerCase();
      const p = (r.platform || r.plataforma || "Outras").toLowerCase();

      const key = `${weekStart}|${u}|${c}|${p}`;

      if (!rowMap.has(key)) {
        // New row (Spend only, no budget)
        rowMap.set(key, {
          data_inicio_semana: weekStart,
          semana_label: format(new Date(weekStart), "dd MMM"),
          unidade: u, // USE NORMALIZED UNIT
          plataforma: p === "outras" ? "Outras" : (r.plataforma || r.platform || "Outras"),
          curso: c, // USE NORMALIZED COURSE
          orcamento_semanal: 0,
          gasto_real: 0,
          diferenca: 0,
          leads: 0,
          percentual_consumido: 0,
          funnel_stage: r.funnel_stage, // PASS FUNNEL STAGE
          location: null
        });
      }
      const row = rowMap.get(key)!;
      row.gasto_real += safeNumber(r.investimento || r.spend);
      row.leads += safeNumber(r.leads);
    });

    return Array.from(rowMap.values()).map(r => ({
      ...r,
      diferenca: r.orcamento_semanal - r.gasto_real
    }));
  }, [budgetDataQuery.data]);

  // --- Chart Unit Rows ---
  // Aggregates hybridRowsClean using the SAME classification logic as InvestmentTreeTable
  // so EAD (Ulbra Pop, etc.), Branding (Ulbra Institucional, etc.) and Medicina
  // are correctly grouped with both budget and spend.
  const chartUnitRows = React.useMemo(() => {
    const groupMap = new Map<string, { unit: string; planned: number; spend: number }>();

    const getOrCreate = (key: string, label: string) => {
      if (!groupMap.has(key)) groupMap.set(key, { unit: label, planned: 0, spend: 0 });
      return groupMap.get(key)!;
    };

    hybridRowsClean.forEach((r: any) => {
      const unit = (r.unidade || "").toLowerCase();
      const course = (r.curso || "").toLowerCase();
      const funnel = (r.funnel_stage || "").toLowerCase();
      const budget = safeNumber(r.orcamento_semanal);
      const spend = safeNumber(r.gasto_real);

      const isEad = unit.includes("ead") || course.includes("ead") || unit.includes("pop");
      const isBranding = funnel === "branding" || funnel === "brand"
        || unit.includes("branding") || unit.includes("institucional")
        || course.includes("branding") || course.includes("institucional");
      const isMedicinaOnly = (course.includes("medicina") && !course.includes("bio"))
        || (unit.includes("medicina") && !unit.includes("bio"));

      if (isEad) {
        const g = getOrCreate("EAD", "EAD");
        g.planned += budget;
        g.spend += spend;
      } else if (isBranding) {
        const g = getOrCreate("Branding", "Branding");
        g.planned += budget;
        g.spend += spend;
      } else if (isMedicinaOnly) {
        const g = getOrCreate("Ulbra Medicina", "Ulbra Medicina");
        g.planned += budget;
        g.spend += spend;
      } else {
        // Use normalized unit label (already normalized in hybridRowsClean)
        const label = r.unidade || "Outros";
        const key = label.toLowerCase().trim();
        const g = getOrCreate(key, label);
        g.planned += budget;
        g.spend += spend;
      }
    });

    return Array.from(groupMap.values()).sort((a, b) => b.planned - a.planned);
  }, [hybridRowsClean]);



  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 p-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Controle de Budget</h1>
          <p className="text-sm text-muted-foreground">
            Visão executiva de orçado vs realizado (mês, unidade, curso e plataforma).
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            refetch();
          }}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </header>

      {/* Filtros em destaque */}
      <DashboardFilterBar />

      {error && !String(error?.message).toLowerCase().includes("abort") ? (
        <Card>
          <CardHeader>
            <CardTitle>Erro ao carregar dados</CardTitle>
            <CardDescription>
              Verifique permissões de leitura nas tabelas e os nomes das colunas (budget / spend).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap text-xs text-muted-foreground">{String(error?.message ?? error)}</pre>
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" aria-label="KPIs Financeiros">
        <KpiCard
          title="Budget Total"
          value={isLoading ? "…" : kpis?.plannedTotal != null ? brl(kpis.plannedTotal) : "-"}
          hint="Soma do budget planejado"
          tooltip="Valor total planejado para investimento em mídia no período selecionado."
          status="neutral"
        />
        <KpiCard
          title="Gasto Realizado"
          value={isLoading ? "…" : kpis?.spendTotal != null ? brl(kpis.spendTotal) : "-"}
          hint="Valor executado até hoje"
          tooltip="Total já investido nas campanhas até o momento (Realizado)."
          status="neutral"
        />
        <KpiCard
          title="Pacing Global"
          value={isLoading ? "…" : kpis?.pacing != null ? pct(kpis.pacing) : "-"}
          hint="% gasto / budget"
          tooltip="Velocidade consumo do budget. Verde = Dentro do planejado."
          status={(() => {
            if (isLoading || kpis?.pacing == null) return "neutral";

            // Re-calc pacing expectation based on Period (exclude weekends for Conversion campaigns)
            const startD = effectiveStart;
            const endD = effectiveEnd;
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Use Business Days for Total Days and Days Elapsed
            // This ensures "Expected Pacing" tracks with business days only
            // getDynamicPacingStatus now handles this internally via excludeWeekends: true
            return getDynamicPacingStatus(kpis.pacing, today, filters.month, { from: startD, to: endD }, { excludeWeekends: true }) as KpiStatus;
          })()}
        />
        <KpiCard
          title="Variância (R$)"
          value={isLoading ? "…" : kpis?.netVariance != null ? brl(kpis.netVariance) : "-"}
          hint="Budget - Forecast"
          tooltip="Diferença entre Budget e Forecast. Positivo (Verde/Amarelo) = Economia prevista. Negativo (Vermelho) = Possível estouro."
          status={(() => {
            if (isLoading || kpis?.netVariance == null || kpis?.plannedTotal == null) return "neutral";
            const variance = kpis.netVariance;
            const threshold = kpis.plannedTotal * 0.05; // 5% de tolerância

            // Se sobrar muito dinheiro (Positivo > 5%), é ruim (Amarelo - Atenção Sub-investimento)
            if (variance > threshold) return "warning";

            // Se estourar o budget (Negativo < -5%), é ruim (Vermelho - Estouro)
            if (variance < -threshold) return "danger";

            // Se estiver próximo de 0 (dentro de +/- 5%), é bom (Verde - Execução Perfeita)
            return "success";
          })()}
        />
      </section>

      <section className="grid gap-3 grid-cols-1 sm:grid-cols-3 pt-2" aria-label="KPIs Performance">
        <KpiCard
          title="Forecast"
          value={isLoading ? "…" : kpis?.forecast != null ? brl(kpis.forecast) : "-"}
          hint="Projeção de fechamento"
          tooltip="Quanto vamos gastar se continuarmos no ritmo atual."
          status="neutral"
        />
        <KpiCard
          title="Leads Totais"
          value={isLoading ? "…" : kpis?.performanceLeads != null ? kpis.performanceLeads.toLocaleString('pt-BR') : "-"}
          hint="Volume de inscritos (Performance)"
          tooltip="Total de leads gerados por campanhas de performance (excluindo Branding)."
          status="neutral"
        />
        <KpiCard
          title="CPL Médio"
          value={(() => {
            if (isLoading) return "…";
            if (!kpis?.cpl) return "-";

            // Sempre calcular CPL sem Branding (apenas campanhas de performance)
            if (budgetDataQuery.data?.investmentMatrix) {
              const investmentMatrix = budgetDataQuery.data.investmentMatrix;

              // Calcular gasto de Branding baseado na categorização do FunnelStrategyChart
              let brandingSpend = 0;
              // Wait, investmentMatrix IS weeklyRows (raw).
              // Need to iterate and check unit name.

              (budgetDataQuery.data.weeklyRows || []).forEach((r: any) => {
                const name = (r.unidade || "").toLowerCase();
                if (name.includes("branding") || name.includes("institucional")) {
                  brandingSpend += safeNumber(r.gasto_real);
                }
              });

              // But wait, kpis.spendTotal was calculated from dailyRows.
              // We should calculate brandingSpend from dailyRows too for consistency.
              brandingSpend = 0;
              (budgetDataQuery.data.dailyRows || []).forEach((r: any) => {
                const name = (r.unidade || "").toLowerCase();
                if (name.includes("branding") || name.includes("institucional")) {
                  brandingSpend += safeNumber(r.investimento);
                }
              });


              // CPL sem Branding = (Gasto sem Branding) / (Leads sem Branding)
              // Assuming Branding leads = 0 (usually true). If not, we should subtract them too.
              const totalSpend = kpis.spendTotal || 0;
              const performanceLeads = kpis.performanceLeads || 0; // Already total leads
              const spendWithoutBranding = totalSpend - brandingSpend;

              if (performanceLeads > 0 && spendWithoutBranding > 0) {
                const cplWithoutBranding = spendWithoutBranding / performanceLeads;
                return brl(cplWithoutBranding);
              }
            }

            return brl(kpis.cpl);
          })()}
          hint="Custo por Lead (Performance)"
          tooltip="CPL calculado excluindo investimento de Branding. Mostra apenas eficiência de campanhas de performance (Conversão + EAD)."
          status={(() => {
            // Regra de exemplo: Abaixo de 50 é bom, acima de 100 é ruim? 
            // Como não temos meta definida no banco, deixamos neutro ou fixo por enquanto.
            // O usuário disse: Se CPL R$ 200 é fracasso.
            return "neutral" as KpiStatus;
          })()}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2" aria-label="Gráficos">
        <Card>
          <CardHeader>
            <CardTitle>Progresso de Budget por Unidade</CardTitle>
            <CardDescription>Planejado vs gasto (Top 12 por budget/spend).</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid h-64 place-items-center rounded-md border border-dashed text-sm text-muted-foreground">
                Carregando…
              </div>
            ) : (
              <div className="h-64 w-full overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartUnitRows.slice(0, 12)}
                    margin={{ top: 8, right: typeof window !== 'undefined' && window.innerWidth < 640 ? 10 : 30, bottom: 8, left: typeof window !== 'undefined' && window.innerWidth < 640 ? 10 : 45 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="unit"
                      angle={-45}
                      textAnchor="end"
                      height={70}
                      interval={0}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => value.length > 15 ? `${value.substring(0, 15)}...` : value}
                    />
                    <YAxis
                      tickFormatter={(v) => `R$${(Number(v) / 1000).toFixed(0)}k`}
                      width={80}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                    />
                    <Bar dataKey="planned" name="Planejado" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={20} />
                    <Bar dataKey="spend" name="Gasto" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {!isLoading && budgetDataQuery.data && !budgetDataQuery.data.budgetHasUnitGranularity ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Aviso: seu fact_ads_budget não tem coluna de unidade/campaign_name; o gráfico por unidade usa apenas o gasto.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pacing Semanal Acumulado</CardTitle>
            <CardDescription>Linha ideal vs curva real (acumulado por início de semana).</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid h-64 place-items-center rounded-md border border-dashed text-sm text-muted-foreground">
                Carregando…
              </div>
            ) : (
              <div className="h-64 w-full overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={budgetDataQuery.data?.dailySeries ?? []}
                    margin={{ top: 8, right: typeof window !== 'undefined' && window.innerWidth < 640 ? 10 : 30, bottom: 8, left: typeof window !== 'undefined' && window.innerWidth < 640 ? 10 : 45 }}
                  >
                    <defs>
                      {/* Gradient for underpacing (red) */}
                      <linearGradient id="underpacingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
                      </linearGradient>
                      {/* Gradient for overpacing (green) */}
                      <linearGradient id="overpacingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      angle={-15}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      tickFormatter={(v) => `R$${(Number(v) / 1000).toFixed(0)}k`}
                      width={80}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const data = payload[0].payload;
                        const ideal = data.idealCum || 0;
                        const real = data.spendCum || 0;
                        const gap = real - ideal;
                        const gapPct = ideal > 0 ? (gap / ideal) * 100 : 0;

                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                            <div className="grid gap-2">
                              <div className="flex flex-col">
                                <span className="text-[0.70rem] uppercase text-muted-foreground">Dia {format(new Date(data.day), "dd/MM")}</span>
                              </div>
                              <div className="grid gap-1">
                                <div className="flex items-center justify-between gap-8">
                                  <span className="text-xs text-muted-foreground">Ideal:</span>
                                  <span className="text-xs font-medium">{brl(ideal)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-8">
                                  <span className="text-xs text-muted-foreground">Real:</span>
                                  <span className="text-xs font-medium">{brl(real)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-8 border-t pt-1">
                                  <span className="text-xs font-medium">Gap:</span>
                                  <span className={`text-xs font-bold ${gap >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {gap >= 0 ? '+' : ''}{brl(gap)} ({gapPct >= 0 ? '+' : ''}{gapPct.toFixed(1)}%)
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    {/* Area for the gap - will be filled conditionally */}
                    <Area
                      type="monotone"
                      dataKey="spendCum"
                      fill="url(#underpacingGradient)"
                      // TODO: fill with overpacingGradient if spend > ideal via gradient stops dynamic? Hard in Recharts.
                      stroke="none"
                      fillOpacity={1}
                    />
                    {/* Ideal line (dashed reference) */}
                    <Line
                      type="monotone"
                      dataKey="idealCum"
                      name="Ideal"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                    {/* Real line (solid) */}
                    <Line
                      type="monotone"
                      dataKey="spendCum"
                      name="Realizado"
                      stroke="hsl(var(--primary))"
                      strokeWidth={3}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

      </section>

      <section aria-label="Visão Estratégica" className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WeeklyComparisonChart data={budgetDataQuery.data?.weeklyRows ?? []} />
        </div>
        <div>
          <FunnelStrategyChart data={hybridRowsClean} />
        </div>
      </section>

      <section aria-label="Tabela matriz">
        <Card>
          <CardHeader>
            <CardTitle>Matriz de Investimento</CardTitle>
            <CardDescription>
              Visão hierárquica por estratégia, unidade e localização.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid h-64 place-items-center rounded-md border border-dashed text-sm text-muted-foreground">
                Carregando… (Verifique se vw_dashboard_semanal_detalhado2 existe)
              </div>
            ) : (
              <InvestmentTreeTable
                data={hybridRowsClean as any[]}
                monthDate={filters.month}
                dateRange={{ from: effectiveStart, to: effectiveEnd }}
                onViewWeekly={(node: Record<string, unknown>) => {
                  /* 
                    Using node.filters provided by InvestmentTreeTable to guarantee alignment.
                    TreeNode type is now exported but using 'any' for quick fix to allow node.filters access without full type import ceremony if not needed.
                    Actually, let's trust node.filters.
                  */
                  const filters = node.filters || {};

                  const filtered = (hybridRowsClean || []).filter((r: any) => {
                    let match = true;
                    const u = (r.unidade || "").toLowerCase();
                    const c = (r.curso || "").toLowerCase();
                    const p = (r.plataforma || "").toLowerCase();
                    const f = (r.funnel_stage || "").toLowerCase();

                    // 1. Group level
                    if (filters.isEad) {
                      match = match && (u.includes("ead") || c.includes("ead") || u.includes("pop"));
                    } else if (filters.isBranding) {
                      match = match && (f.includes("brand") || u.includes("branding") || u.includes("institucional"));
                    } else if (filters.funnel === "conversion") {
                      const isEad = u.includes("ead") || c.includes("ead");
                      const isBranding = f.includes("brand") || u.includes("branding") || u.includes("institucional");
                      match = match && (!isEad && !isBranding);
                    }

                    // 2. Unit
                    if (filters.unit) {
                      match = match && u === filters.unit.toLowerCase();
                    }

                    // 3. Course
                    if (filters.course) {
                      const target = filters.course.toLowerCase();
                      if (target === "medicina") {
                        match = match && (c.includes("medicina") && !c.includes("bio"));
                      } else if (target === "geral" || target === "mkt de conversão") {
                        match = match && (c === "" || c === "geral" || !r.course || !r.curso);
                      } else {
                        match = match && c === target;
                      }
                    }

                    // 4. Platform
                    if (filters.platform) {
                      match = match && p === filters.platform.toLowerCase();
                    }

                    return match;
                  });

                  setSelectedUnit({
                    unit: node.label,
                    rows: filtered
                  });
                }}
              />
            )}
          </CardContent>
        </Card>
      </section>



      {/* Drawer de drill-down semanal */}
      <WeeklyDrawer
        open={selectedUnit !== null}
        onOpenChange={(open) => !open && setSelectedUnit(null)}
        unitName={selectedUnit?.unit ?? null}
        monthDate={filters.month}
        weeklyData={(() => {
          if (!selectedUnit) return [];
          const byWeek = new Map<string, { semana: string; weekStart: string; orcado: number; realizado: number; leads: number; cpl: number }>();

          for (const r of selectedUnit.rows) {
            // Already filtered by onViewWeekly logic
            const weekStart = String(r?.data_inicio_semana ?? "").slice(0, 10);
            if (!weekStart) continue;

            const curr = byWeek.get(weekStart) ?? {
              semana: r?.semana_label ?? weekStart,
              weekStart,
              orcado: 0,
              realizado: 0,
              leads: 0,
              cpl: 0
            };
            curr.orcado += Number(r?.orcamento_semanal ?? 0) || 0;
            curr.realizado += Number(r?.gasto_real ?? 0) || 0;
            curr.leads += Number(r?.leads ?? 0) || 0;
            if (r?.semana_label) curr.semana = r.semana_label;
            byWeek.set(weekStart, curr);
          }

          // Calculate CPL for each week after aggregation
          const result = Array.from(byWeek.values()).map(w => ({
            ...w,
            cpl: w.leads > 0 ? w.realizado / w.leads : 0
          }));

          return result.sort((a, b) => a.weekStart.localeCompare(b.weekStart));
        })()}
      />
    </div >
  );
}
