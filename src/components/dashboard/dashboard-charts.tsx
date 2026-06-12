"use client"

import { Droplets, Sprout, ChevronsRight, Utensils, TestTube, Wheat, Bone, Atom } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart"
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip, Pie, PieChart, Cell, Brush } from "recharts"
import type { RawMaterialData } from "@/lib/mock-data"
import { DataCard } from "./data-card"
import * as React from 'react'

interface TrendChartsProps {
  data: RawMaterialData[]
}

const chartConfig = {
  protein: { label: "Proteína", color: "hsl(var(--chart-1))", icon: ChevronsRight },
  moisture: { label: "Humedad", color: "hsl(var(--chart-2))", icon: Droplets },
  fat: { label: "Grasa", color: "hsl(var(--chart-3))", icon: Utensils },
  fiber: { label: "Fibra", color: "hsl(var(--chart-4))", icon: Sprout },
  ash: { label: "Ceniza", color: "hsl(var(--chart-5))", icon: TestTube },
  starch: { label: "Almidón", color: "hsl(var(--chart-1))", icon: Wheat },
  calcium: { label: "Calcio", color: "hsl(var(--chart-2))", icon: Bone },
  phosphorus: { label: "Fósforo", color: "hsl(var(--chart-3))", icon: Atom },
}

type Metric = keyof typeof chartConfig;
const metrics = Object.keys(chartConfig) as Metric[];

const calculateStats = (data: RawMaterialData[], key: Metric) => {
    if (data.length === 0) return { avg: 0, stdDev: 0 };
    const values = data.map(d => (d[key] as number) || 0);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    
    if (values.length < 2) return { avg, stdDev: 0 };
    
    const variance = values.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / (values.length - 1);
    const stdDev = Math.sqrt(variance);
    
    return { avg, stdDev };
};

const aggregateTrendData = (data: RawMaterialData[], key: Metric) => {
    const trendAggregated = [...data].reduce<Record<string, { total: number; count: number }>>((acc, d) => {
        const day = d.date.split('T')[0];
        if (!acc[day]) {
            acc[day] = { total: 0, count: 0 };
        }
        acc[day].total += (d[key] as number) || 0;
        acc[day].count += 1;
        return acc;
    }, {});

    return Object.entries(trendAggregated)
        .map(([date, { total, count }]) => ({
            date,
            displayDate: new Date(date + 'T00:00:00Z').toLocaleDateString('es-ES', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
            value: parseFloat((total / count).toFixed(2)),
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

const TrendLineChart = ({ data, metric }: { data: RawMaterialData[], metric: Metric }) => {
    const trendData = React.useMemo(() => aggregateTrendData(data, metric), [data, metric]);
    const config = chartConfig[metric];

    if (trendData.length < 2) {
        return (
            <div className="flex items-center justify-center h-[250px] text-center text-muted-foreground">
                <p>No hay suficientes datos para una tendencia.</p>
            </div>
        );
    }
    
    return (
        <ChartContainer config={{[metric]: config}} className="h-[250px] w-full">
            <LineChart data={trendData} margin={{ left: 0, right: 20, top: 5, bottom: 5 }} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="displayDate" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tickMargin={8} fontSize={12} tickFormatter={(tick) => `${tick.toFixed(1)}%`} />
                <RechartsTooltip content={<ChartTooltipContent indicator="line" nameKey="value" formatter={(value) => `${value}%`} />} />
                <Line type="monotone" dataKey="value" stroke={config.color} strokeWidth={2} dot={false} name={config.label} />
                <Brush dataKey="displayDate" height={30} stroke={config.color} travellerWidth={15} />
            </LineChart>
        </ChartContainer>
    );
};

export function TrendCharts({ data }: TrendChartsProps) {
  const memoizedData = React.useMemo(() => {
    if (data.length === 0) return null;

    const stats = metrics.reduce((acc, key) => {
        const { avg, stdDev } = calculateStats(data, key);
        acc[key] = {
            avg: avg.toFixed(2),
            stdDev: stdDev.toFixed(2),
        };
        return acc;
    }, {} as Record<Metric, { avg: string, stdDev: string }>);

    const compositionData = metrics
      .filter(key => parseFloat(stats[key].avg) > 0.1)
      .map(key => ({
        name: chartConfig[key].label,
        value: parseFloat(stats[key].avg),
        fill: chartConfig[key].color
      }));

    return { stats, compositionData };
  }, [data]);

  if (!memoizedData) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 border-2 border-dashed rounded-lg bg-card">
        <ChevronsRight className="h-16 w-16 text-muted-foreground" />
        <h2 className="mt-4 text-xl font-semibold">No Hay Datos Para Mostrar</h2>
        <p className="mt-2 text-muted-foreground">Ajusta o reinicia los filtros para ver algunos datos.</p>
      </div>
    );
  }

  const { stats, compositionData } = memoizedData;

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {metrics.map(metric => (
            <DataCard 
              key={metric} 
              title={`Prom. ${chartConfig[metric].label}`} 
              value={`${stats[metric].avg}%`} 
              description={`DE: ${stats[metric].stdDev}%`}
              icon={chartConfig[metric].icon} 
            />
        ))}
      </div>
        
      <Card>
        <CardHeader>
          <CardTitle>Tendencias de Parámetros</CardTitle>
          <CardDescription>Valor promedio de cada parámetro a lo largo del tiempo según los filtros actuales.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-y-8 gap-x-4 md:grid-cols-2">
            {metrics.map(metric => {
                const Icon = chartConfig[metric].icon;
                return (
                    <div key={metric}>
                        <h3 className="text-md font-semibold mb-2 flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            Tendencia de {chartConfig[metric].label}
                        </h3>
                        <TrendLineChart data={data} metric={metric} />
                    </div>
                );
            })}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Composición Promedio</CardTitle>
          <CardDescription>Desglose promedio de las materias primas según los filtros actuales.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center">
          <ChartContainer config={chartConfig} className="h-[350px] w-full max-w-lg">
            <PieChart accessibilityLayer>
              <RechartsTooltip content={<ChartTooltipContent hideLabel formatter={(value, name) => [`${(value as number).toFixed(2)}%`, name]} />} />
              <Pie data={compositionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120}>
                {compositionData.map((entry) => (<Cell key={`cell-${entry.name}`} fill={entry.fill} />))}
              </Pie>
              <ChartLegend content={<ChartLegendContent />} />
            </PieChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
