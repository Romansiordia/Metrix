"use client"

import { BarChart as BarChartIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip } from "recharts"
import type { RawMaterialData } from "@/lib/mock-data"
import * as React from 'react'
import { Atom, Bone, ChevronsRight, Droplets, Sprout, TestTube, Utensils, Wheat } from "lucide-react"
import { DataCard } from "./data-card"

interface DistributionChartsProps {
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

const aggregateDataForHistogram = (data: RawMaterialData[], key: Metric, bins = 10) => {
    if (data.length === 0) return [];
    
    const values = data.map(d => (d[key as keyof RawMaterialData] as number) || 0);
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    if (min === max) {
        return [{ name: `${min.toFixed(1)}%`, count: data.length }];
    }
    
    const binSize = (max - min) / bins;

    if (binSize === 0) {
      return [{ name: `${min.toFixed(1)}%`, count: data.length }];
    }

    const histogram = Array.from({ length: bins }, (_, i) => {
        const binStart = min + i * binSize;
        const binEnd = binStart + binSize;
        return { name: `${binStart.toFixed(1)}-${binEnd.toFixed(1)}%`, count: 0 };
    });

    values.forEach(value => {
        let binIndex = Math.floor((value - min) / binSize);
        if (value === max) { binIndex = bins - 1; }
        if (histogram[binIndex]) { histogram[binIndex].count++; }
    });

    return histogram;
};

const DistributionHistogram = ({ data, metric }: { data: RawMaterialData[], metric: Metric }) => {
    const histogramData = React.useMemo(() => aggregateDataForHistogram(data, metric, 8), [data, metric]);
    const config = chartConfig[metric];

    if (histogramData.length === 0) {
        return (
            <div className="flex items-center justify-center h-[200px] text-center text-muted-foreground">
                <p>No hay suficientes datos para distribución.</p>
            </div>
        );
    }

    return (
        <ChartContainer config={{count: {label: 'Conteo'}}} className="h-[200px] w-full">
            <BarChart data={histogramData} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                <YAxis tickMargin={8} fontSize={12} />
                <RechartsTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="count" fill={config.color} radius={4} name="Nro. de Muestras" />
            </BarChart>
        </ChartContainer>
    );
};

export function DistributionCharts({ data }: DistributionChartsProps) {
  const stats = React.useMemo(() => {
    if (data.length === 0) return null;

    return metrics.reduce((acc, key) => {
      const { avg, stdDev } = calculateStats(data, key);
      acc[key] = {
        avg: avg.toFixed(2),
        stdDev: stdDev.toFixed(2),
      };
      return acc;
    }, {} as Record<Metric, { avg: string, stdDev: string }>);
  }, [data]);

  if (data.length === 0 || !stats) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 border-2 border-dashed rounded-lg bg-card">
        <BarChartIcon className="h-16 w-16 text-muted-foreground" />
        <h2 className="mt-4 text-xl font-semibold">No Hay Datos Para Mostrar</h2>
        <p className="mt-2 text-muted-foreground">Ajusta o reinicia los filtros para ver algunos datos.</p>
      </div>
    );
  }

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
                <CardTitle>Distribución de Parámetros</CardTitle>
                <CardDescription>Histograma de cada parámetro en todas las muestras según los filtros actuales.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-y-8 gap-x-4 md:grid-cols-2">
                {metrics.map(metric => {
                    const Icon = chartConfig[metric].icon;
                    return (
                        <div key={metric}>
                            <h3 className="text-md font-semibold mb-2 flex items-center gap-2">
                                <Icon className="h-4 w-4 text-muted-foreground" />
                                Distribución de {chartConfig[metric].label}
                            </h3>
                            <DistributionHistogram data={data} metric={metric} />
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    </div>
  );
}
