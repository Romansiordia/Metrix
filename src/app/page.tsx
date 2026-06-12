"use client"

import * as React from "react";
import * as XLSX from "xlsx";
import { mockData } from "@/lib/mock-data";
import type { RawMaterialData } from "@/lib/mock-data";
import { FilterPanel, type Filters } from "@/components/dashboard/filter-panel";
import { TrendCharts } from "@/components/dashboard/dashboard-charts";
import { DistributionCharts } from "@/components/dashboard/distribution-charts";
import { StatisticsTable } from "@/components/dashboard/statistics-table";
import { isWithinInterval, parseISO, isValid, formatISO, parse } from 'date-fns';
import { useToast } from "@/hooks/use-toast";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PanelLeft, Upload, Bot, Loader2, ChevronsRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/logo";
import { analyzeData, type AnalyzeDataOutput } from "@/ai/flows/analyze-data-flow";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";


const initialFilters: Filters = {
  dateRange: undefined,
  product: '',
  client: '',
  provider: '',
  origin: '',
};

const getRowValue = (row: any, ...keys: string[]): any => {
    for (const key of keys) {
        const rowKey = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase());
        if (rowKey && row[rowKey] !== undefined && row[rowKey] !== null) {
            return row[rowKey];
        }
    }
    return undefined;
};

export default function DashboardPage() {
  const { toast } = useToast();
  const [filters, setFilters] = React.useState<Filters>(initialFilters);
  const [data, setData] = React.useState<RawMaterialData[]>(mockData);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const isInitialProductFilterMount = React.useRef(true);

  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analysisResult, setAnalysisResult] = React.useState<AnalyzeDataOutput | null>(null);

  React.useEffect(() => {
    if (isInitialProductFilterMount.current) {
        isInitialProductFilterMount.current = false;
        return;
    }
    setFilters(prevFilters => ({
        ...prevFilters,
        client: '',
        provider: '',
        origin: '',
    }));
  }, [filters.product]);

  const uniqueValues = React.useMemo(() => {
    const dataForSecondaryFilters = filters.product
      ? data.filter(d => d.product === filters.product)
      : data;

    return {
      products: [...new Set(data.map(d => d.product))].filter(Boolean).sort(),
      clients: [...new Set(dataForSecondaryFilters.map(d => d.client))].filter(Boolean).sort(),
      providers: [...new Set(dataForSecondaryFilters.map(d => d.provider))].filter(Boolean).sort(),
      origins: [...new Set(dataForSecondaryFilters.map(d => d.origin))].filter(Boolean).sort(),
    };
  }, [data, filters.product]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const fileData = e.target?.result;
        if (!fileData) {
            throw new Error("No se pudieron leer los datos del archivo.");
        }
        const workbook = XLSX.read(fileData, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const newRawData = jsonData
          .map((row, index): RawMaterialData | null => {
            const product = String(getRowValue(row, 'product', 'producto') || '');
            const client = String(getRowValue(row, 'client', 'cliente') || '');

            if (!product || !client) {
              return null;
            }
            
            const dateValue = getRowValue(row, 'date', 'fecha');
            let date: Date;
            
            if (dateValue instanceof Date) {
              date = dateValue;
            } else if (typeof dateValue === 'string') {
              date = parse(dateValue, 'dd/MM/yyyy', new Date());
              if (!isValid(date)) {
                date = parse(dateValue, 'dd/MM/yy', new Date());
              }
              if (!isValid(date)) {
                date = parseISO(dateValue);
              }
              if (!isValid(date)) {
                date = new Date(dateValue);
              }
            } else {
              date = new Date(NaN);
            }

            if (!isValid(date)) {
                throw new Error(`Fecha inválida en la fila ${index + 2}. No se pudo procesar '${dateValue}'. Por favor, use 'dd/MM/yyyy', 'dd/MM/yy' o 'yyyy-MM-dd'.`);
            }

            return {
                id: getRowValue(row, 'id') || index + 1,
                date: formatISO(date),
                product,
                client,
                provider: String(getRowValue(row, 'provider', 'proveedor') || ''),
                origin: String(getRowValue(row, 'origin', 'origen') || ''),
                protein: Number(getRowValue(row, 'protein', 'proteina', 'proteína') || 0),
                moisture: Number(getRowValue(row, 'moisture', 'humedad') || 0),
                fat: Number(getRowValue(row, 'fat', 'grasa') || 0),
                fiber: Number(getRowValue(row, 'fiber', 'fibra') || 0),
                ash: Number(getRowValue(row, 'ash', 'ceniza') || 0),
                starch: Number(getRowValue(row, 'starch', 'almidon', 'almidón') || 0),
                calcium: Number(getRowValue(row, 'calcium', 'calcio') || 0),
                phosphorus: Number(getRowValue(row, 'phosphorus', 'fosforo', 'fósforo') || 0),
            };
        })
        .filter((row): row is RawMaterialData => row !== null);
        
        setData(newRawData);
        setFilters(initialFilters);
        
        toast({
          title: "Archivo Subido Exitosamente",
          description: `Se han cargado ${newRawData.length} registros.`,
        });

      } catch (error) {
        console.error("Error procesando el archivo:", error);
        toast({
          variant: "destructive",
          title: "Error al Subir el Archivo",
          description: error instanceof Error ? error.message : "Ocurrió un error desconocido.",
        });
      } finally {
        if(fileInputRef.current) {
            fileInputRef.current.value = "";
        }
      }
    };
    reader.onerror = () => {
        toast({
            variant: "destructive",
            title: "Error de Lectura de Archivo",
            description: "No se pudo leer el archivo seleccionado.",
        });
    }
    reader.readAsArrayBuffer(file);
  };

  const filteredData = React.useMemo(() => {
    return data.filter(item => {
      const { dateRange, product, client, provider, origin } = filters;
      
      if (dateRange?.from) {
        const itemDate = parseISO(item.date);
        const startOfDay = new Date(dateRange.from.setHours(0, 0, 0, 0));
        const endOfDay = dateRange.to ? new Date(dateRange.to.setHours(23, 59, 59, 999)) : new Date(dateRange.from.setHours(23, 59, 59, 999));
        
        if (!isWithinInterval(itemDate, { start: startOfDay, end: endOfDay })) {
          return false;
        }
      }

      if (product && item.product !== product) return false;
      if (client && item.client !== client) return false;
      if (provider && item.provider !== provider) return false;
      if (origin && item.origin !== origin) return false;
      
      return true;
    });
  }, [filters, data]);

  const resetFiltersAndData = () => {
    setFilters(initialFilters);
    setData(mockData);
    setAnalysisResult(null);
    toast({
      title: "Datos y Filtros Reiniciados",
      description: "Mostrando datos de ejemplo originales. Todos los filtros han sido borrados.",
    });
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    try {
      const dataToAnalyze = filteredData.length > 500 ? filteredData.slice(0, 500) : filteredData;

      const result = await analyzeData({
        data: JSON.stringify(dataToAnalyze),
        filters: JSON.stringify(filters),
      });
      setAnalysisResult(result);
    } catch (error) {
      console.error("Error analizando datos:", error);
      toast({
        variant: "destructive",
        title: "Falló el Análisis de IA",
        description: "No se pudieron generar las observaciones. Por favor, inténtelo de nuevo más tarde.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filterPanel = (
    <FilterPanel
      filters={filters}
      setFilters={setFilters}
      resetFilters={resetFiltersAndData}
      uniqueValues={uniqueValues}
    />
  );

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b bg-background px-4 sm:px-6">
        <Sheet>
          <SheetTrigger asChild>
            <Button size="icon" variant="outline" className="lg:hidden">
              <PanelLeft className="h-5 w-5" />
              <span className="sr-only">Alternar Filtros</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="sm:max-w-xs pt-12">
            {filterPanel}
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-4">
          <Logo />
          <div className="flex items-baseline gap-2">
            <h1 className="text-4xl font-semibold tracking-tight">Métricas</h1>
            <span className="text-sm font-medium text-muted-foreground">RSS</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" />
                Subir Datos
            </Button>
            <Input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                accept=".csv,.xlsx"
            />
        </div>
      </header>
      <main className="flex-1">
        <div className="grid gap-8 p-4 sm:p-6 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            {filterPanel}
          </aside>
          <div className="flex flex-col">
            <Tabs defaultValue="trends" className="w-full">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <TabsList className="grid w-full max-w-lg grid-cols-4">
                  <TabsTrigger value="trends">Tendencias</TabsTrigger>
                  <TabsTrigger value="distribution">Distribución</TabsTrigger>
                  <TabsTrigger value="statistics">Estadísticas</TabsTrigger>
                  <TabsTrigger value="ia">Análisis IA</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="trends">
                <TrendCharts data={filteredData} />
              </TabsContent>
              <TabsContent value="distribution">
                <DistributionCharts data={filteredData} />
              </TabsContent>
              <TabsContent value="statistics">
                <StatisticsTable data={filteredData} />
              </TabsContent>
              <TabsContent value="ia">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Bot /> Análisis con Inteligencia Artificial
                        </CardTitle>
                        <CardDescription>
                            Obtén un resumen y observaciones clave de los datos filtrados. Esta es una función experimental.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <Button onClick={handleAnalyze} disabled={isAnalyzing || filteredData.length === 0}>
                            {isAnalyzing ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Bot className="h-4 w-4" />
                            )}
                            <span className="ml-2">Generar Análisis</span>
                        </Button>

                        {isAnalyzing && (
                            <div className="flex items-center justify-center p-8 text-muted-foreground">
                                <Loader2 className="h-8 w-8 animate-spin mr-4" />
                                <p>Analizando datos, por favor espera...</p>
                            </div>
                        )}
                        
                        {!isAnalyzing && !analysisResult && (
                           <div className="flex flex-col items-center justify-center h-full text-center p-8 border-2 border-dashed rounded-lg bg-card/50">
                             <ChevronsRight className="h-16 w-16 text-muted-foreground" />
                             <h2 className="mt-4 text-xl font-semibold">Listo para Analizar</h2>
                             <p className="mt-2 text-muted-foreground">Haz clic en "Generar Análisis" para obtener observaciones de la IA.</p>
                           </div>
                        )}
                        
                        {analysisResult && (
                             <ScrollArea className="h-[calc(100%-6rem)] pr-4 mt-4">
                                {analysisResult && (
                                    <div className="space-y-6 text-sm">
                                        <div>
                                            <h3 className="font-semibold text-lg mb-2">Resumen</h3>
                                            <p className="text-muted-foreground leading-relaxed">{analysisResult.summary}</p>
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-lg mb-2">Observaciones Clave</h3>
                                            <ul className="list-disc pl-5 space-y-3 text-muted-foreground">
                                                {analysisResult.key_observations.map((obs, index) => (
                                                    <li key={index} className="leading-relaxed">{obs}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}
                            </ScrollArea>
                        )}
                    </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}
