"use client"

import * as React from 'react'
import type { RawMaterialData } from "@/lib/mock-data"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Atom, Bone, ChevronsRight, Droplets, Sprout, TestTube, Utensils, Wheat, BarChart3 } from "lucide-react"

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

type ProductStats = {
    min: number;
    max: number;
    avg: number;
    stdDev: number;
    count: number;
}

type StatsByMetric = Record<Metric, Record<string, ProductStats>>;

const calculateAllStats = (data: RawMaterialData[]): StatsByMetric => {
    const stats: StatsByMetric = {} as StatsByMetric;

    // Initialize stats object
    metrics.forEach(metric => {
        stats[metric] = {};
    });

    // Group data by product
    const dataByProduct: Record<string, RawMaterialData[]> = data.reduce((acc, item) => {
        if (!acc[item.product]) {
            acc[item.product] = [];
        }
        acc[item.product].push(item);
        return acc;
    }, {} as Record<string, RawMaterialData[]>);

    // Calculate stats for each product and metric
    for (const product in dataByProduct) {
        const productData = dataByProduct[product];
        metrics.forEach(metric => {
            const values = productData.map(d => (d[metric] as number) || 0).filter(v => v !== null && v !== undefined);
            
            if (values.length > 0) {
                const sum = values.reduce((a, b) => a + b, 0);
                const avg = sum / values.length;
                const min = Math.min(...values);
                const max = Math.max(...values);
                
                const variance = values.length > 1 
                    ? values.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / (values.length - 1)
                    : 0;
                const stdDev = Math.sqrt(variance);

                if (!stats[metric][product]) {
                    stats[metric][product] = { min: 0, max: 0, avg: 0, stdDev: 0, count: 0 };
                }
                
                stats[metric][product] = {
                    min,
                    max,
                    avg,
                    stdDev,
                    count: values.length
                };
            }
        });
    }

    return stats;
};

interface StatisticsTableProps {
    data: RawMaterialData[];
}

export function StatisticsTable({ data }: StatisticsTableProps) {
    const statistics = React.useMemo(() => calculateAllStats(data), [data]);

    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-8 border-2 border-dashed rounded-lg bg-card">
                <BarChart3 className="h-16 w-16 text-muted-foreground" />
                <h2 className="mt-4 text-xl font-semibold">No Hay Datos Para Mostrar</h2>
                <p className="mt-2 text-muted-foreground">Ajusta o reinicia los filtros para ver datos estadísticos.</p>
            </div>
        );
    }
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Resumen Estadístico por Producto</CardTitle>
                <CardDescription>Estadísticas detalladas para cada parámetro, agrupadas por producto.</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="single" collapsible className="w-full">
                    {metrics.map(metric => {
                        const metricData = statistics[metric];
                        const productsWithData = Object.keys(metricData);

                        if (productsWithData.length === 0) return null;

                        const Icon = chartConfig[metric].icon;
                        
                        return (
                            <AccordionItem value={metric} key={metric}>
                                <AccordionTrigger className="text-md font-semibold">
                                    <div className="flex items-center gap-2">
                                        <Icon className="h-4 w-4 text-muted-foreground" />
                                        {chartConfig[metric].label}
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="font-bold">Producto</TableHead>
                                                <TableHead className="text-right font-bold">Muestras</TableHead>
                                                <TableHead className="text-right font-bold">Mín (%)</TableHead>
                                                <TableHead className="text-right font-bold">Máx (%)</TableHead>
                                                <TableHead className="text-right font-bold">Promedio (%)</TableHead>
                                                <TableHead className="text-right font-bold">DE (%)</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {productsWithData.sort().map(product => (
                                                <TableRow key={product}>
                                                    <TableCell className="font-medium">{product}</TableCell>
                                                    <TableCell className="text-right">{metricData[product].count}</TableCell>
                                                    <TableCell className="text-right">{metricData[product].min.toFixed(2)}</TableCell>
                                                    <TableCell className="text-right">{metricData[product].max.toFixed(2)}</TableCell>
                                                    <TableCell className="text-right">{metricData[product].avg.toFixed(2)}</TableCell>
                                                    <TableCell className="text-right">{metricData[product].stdDev.toFixed(2)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        );
                    })}
                </Accordion>
            </CardContent>
        </Card>
    );
}
