import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

function ChartTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border bg-background p-2 shadow-sm">
        <div className="grid gap-2">
          <div className="flex flex-col">
            <span className="text-[0.70rem] uppercase text-muted-foreground">
              {label}
            </span>
            <span className="font-bold text-muted-foreground">
              {payload[0].payload.fullname}
            </span>
          </div>
          <div className="grid gap-1">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center gap-2">
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-xs font-medium">
                  {entry.name}:{" "}
                  {entry.value.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function WeeklyComparisonChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Evolução Semanal</CardTitle>
          <CardDescription>Sem dados para exibir.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Agrupar por semana (somar todas as unidades)
  const grouped = data.reduce((acc: any, row: any) => {
    const week = row.semana_label || row.data_inicio_semana;
    if (!acc[week]) {
      acc[week] = { week, orcamento: 0, gasto: 0 };
    }
    acc[week].orcamento += Number(row.orcamento_semanal || 0);
    acc[week].gasto += Number(row.gasto_real || 0);
    return acc;
  }, {});

  const chartData = Object.values(grouped).sort((a: any, b: any) => {
    // Tentar ordenar por data se possível, senão string
    return a.week.localeCompare(b.week);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Evolução Semanal (Global)</CardTitle>
        <CardDescription>Comparativo de Budget vs Gasto semana a semana.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="week" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                tickFormatter={(v) => `R$${(Number(v) / 1000).toFixed(0)}k`}
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="rounded-lg border bg-background p-2 shadow-sm">
                        <span className="text-xs font-bold mb-1 block">{label}</span>
                        <div className="text-xs text-muted-foreground">
                          Budget: {Number(payload[0].value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </div>
                        <div className="text-xs text-primary font-medium">
                          Gasto: {Number(payload[1].value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="orcamento" name="Budget" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={30} />
              <Bar dataKey="gasto" name="Gasto" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

const STRATEGY_COLORS: Record<string, string> = {
  "Branding (Awareness)": "#8b5cf6",
  "Tráfego (Consideração)": "#3b82f6",
  "Conversão (Captura)": "#10b981",
};

function FunnelStrategyChart({ data }: { data: any[] }) {
  // Agregar por Funnel Stage com as mesmas regras combinadas do componente de Tabela
  const strategyData = React.useMemo(() => {
    const agg: Record<string, number> = {
      "Branding (Awareness)": 0,
      "Tráfego (Consideração)": 0,
      "Conversão (Captura)": 0,
    };

    let totalSpend = 0;

    data.forEach(d => {
      // Regra de categorização idêntica à InvestmentTreeTable (`onViewWeekly`)
      const u = (d.unidade || d.unit || "").toLowerCase();
      const f = (d.funnel_stage || "").toLowerCase();
      const c = (d.curso || d.course || "").toLowerCase();

      const isBranding = f.includes("brand") || u.includes("branding") || u.includes("institucional") || u.includes("video") || c.includes("brand");
      const isTraffic = f.includes("consid") || u.includes("trafego") || u.includes("visitas") || c.includes("trafego");

      let stage = "Conversão (Captura)"; // Default para Ulbra Performance
      if (isBranding) {
        stage = "Branding (Awareness)";
      } else if (isTraffic) {
        stage = "Tráfego (Consideração)";
      }

      const spend = Number(d.gasto_real ?? d.spend ?? 0);
      if (spend > 0) {
        agg[stage] += spend;
        totalSpend += spend;
      }
    });

    return Object.entries(agg)
      .map(([name, value]) => ({
        name,
        value,
        percent: totalSpend > 0 ? value / totalSpend : 0
      }))
      .filter(d => d.value > 0);
  }, [data]);

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }: any) => {
    const RADIAN = Math.PI / 180;
    // Posição no meio do donut radialmente
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.05) return null; // Não exibe o rótulo se for muito pequeno

    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight="bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle>Investimento Estratégico</CardTitle>
        <CardDescription>O "Gasto Realizado" nas etapas de funil.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={strategyData}
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                nameKey="name"
                labelLine={false}
                label={renderCustomizedLabel}
              >
                {strategyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={STRATEGY_COLORS[entry.name] || "#000"} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="rounded border bg-background p-2 text-xs shadow-sm">
                        <span className="font-bold flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ background: payload[0].color }} />
                          {d.name}
                        </span>
                        <div className="mt-1 flex justify-between gap-4">
                          <span className="text-muted-foreground">Investido:</span>
                          <span className="font-medium">R$ {d.value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Fatia:</span>
                          <span className="font-medium">{(d.percent * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    )
                  }
                  return null;
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={20}
                iconType="circle"
                wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function PlatformDonutChart({ data }: { data: any[] }) {
  // Agregar por Plataforma
  const platformData = React.useMemo(() => {
    const agg: Record<string, number> = {};
    data.forEach(d => {
      // d.platform might be inside children or we flat it?
      // Assuming 'data' is the investmentMatrix (roots). 
      // Roots are units. We need to sum up everything? 
      // Actually investmentMatrix structure is Unit -> Children (platform/course).
      // Let's iterate deeply or rely on specific breakdown if available.
      // For simplicity, let's assume we can't easily get platform from the Top Level Unit grouping 
      // UNLESS we passed a flat list. 
      // Let's try to infer from what we have or skip.
      // Better: use filtered flat list if possible.
      // Workaround: We will use the UNIT name to guess? No.
      // Let's skip valid platform data for now or use a placeholder if complex.
    });
    return [];
  }, [data]);

  return null; // Placeholder until we have platform breakdown ready
}

export { ChartTooltip, WeeklyComparisonChart, FunnelStrategyChart, PlatformDonutChart };
