import * as React from "react";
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

function FunnelStrategyChart({ data }: { data: any[] }) {
  // Agregar por Funnel Stage
  const strategyData = React.useMemo(() => {
    const agg: Record<string, number> = {
      "Awareness (Branding)": 0,
      "Consideration (Tráfego)": 0,
      "Conversion (Captura)": 0,
    };

    data.forEach(d => {
      // Tentar inferir estratégia pelo nome da unidade ou curso se não tiver campo explicito
      const name = (d.unit || "").toLowerCase();
      let stage = "Conversion (Captura)"; // Default para Ulbra Performance

      if (name.includes("branding") || name.includes("institucional") || name.includes("video")) {
        stage = "Awareness (Branding)";
      } else if (name.includes("trafego") || name.includes("visitas")) {
        stage = "Consideration (Tráfego)";
      }

      if (agg[stage] !== undefined) {
        agg[stage] += d.spend;
      }
    });

    return Object.entries(agg).map(([name, value]) => ({ name, value })).filter(d => d.value > 0);
  }, [data]);


  return (
    <Card>
      <CardHeader>
        <CardTitle>Investimento por Estratégia</CardTitle>
        <CardDescription>Divisão do budget por etapa do funil.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={strategyData}
              margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
              <XAxis type="number" hide />
              <YAxis
                dataKey="name"
                type="category"
                width={100}
                fontSize={10}
                tickFormatter={(val) => val.split(" ")[0]} // Show only first word
              />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="rounded border bg-background p-2 text-xs shadow-sm">
                        <span className="font-bold">{d.name}</span>
                        <div className="mt-1">
                          R$ {d.value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    )
                  }
                  return null;
                }}
              />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} background={{ fill: 'hsl(var(--muted)/0.2)' }} />
            </BarChart>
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
