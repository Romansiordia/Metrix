"use client"

import * as React from "react"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import { Calendar as CalendarIcon, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"

export interface Filters {
  dateRange: DateRange | undefined;
  product: string;
  client: string;
  provider: string;
  origin: string;
}

interface FilterPanelProps {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  resetFilters: () => void;
  uniqueValues: {
    products: string[];
    clients: string[];
    providers: string[];
    origins: string[];
  };
  className?: string;
}

export function FilterPanel({ filters, setFilters, resetFilters, uniqueValues, className }: FilterPanelProps) {
  const handleSelectChange = (field: keyof Omit<Filters, 'dateRange'>) => (value: string) => {
    setFilters(prev => ({ ...prev, [field]: value === 'all' ? '' : value }));
  };
  
  const handleDateChange = (dateRange: DateRange | undefined) => {
    setFilters(prev => ({ ...prev, dateRange }));
  };

  return (
    <Card className={cn("sticky top-6", className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Filtros</CardTitle>
        <Button variant="ghost" size="icon" onClick={resetFilters} aria-label="Reiniciar filtros">
          <RotateCcw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="grid gap-6 pt-4">
        <div className="grid gap-2">
          <Label htmlFor="date">Rango de fechas</Label>
          <DateRangePicker date={filters.dateRange} onDateChange={handleDateChange} />
        </div>
        
        <FilterSelect
          label="Producto"
          value={filters.product}
          onValueChange={handleSelectChange('product')}
          options={uniqueValues.products}
          placeholder="Todos los Productos"
        />

        <FilterSelect
          label="Cliente"
          value={filters.client}
          onValueChange={handleSelectChange('client')}
          options={uniqueValues.clients}
          placeholder="Todos los Clientes"
        />

        <FilterSelect
          label="Proveedor"
          value={filters.provider}
          onValueChange={handleSelectChange('provider')}
          options={uniqueValues.providers}
          placeholder="Todos los Proveedores"
        />
        
        <FilterSelect
          label="Origen"
          value={filters.origin}
          onValueChange={handleSelectChange('origin')}
          options={uniqueValues.origins}
          placeholder="Todos los Orígenes"
        />
      </CardContent>
    </Card>
  )
}

function DateRangePicker({ date, onDateChange, className }: { date: DateRange | undefined, onDateChange: (date: DateRange | undefined) => void, className?: string }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, "dd/MM/yyyy")} -{" "}
                  {format(date.to, "dd/MM/yyyy")}
                </>
              ) : (
                format(date.from, "dd/MM/yyyy")
              )
            ) : (
              <span>Elige un rango</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={onDateChange}
            numberOfMonths={1}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

interface FilterSelectProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: string[];
  placeholder: string;
}

function FilterSelect({ label, value, onValueChange, options, placeholder }: FilterSelectProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={label.toLowerCase()}>{label}</Label>
      <Select value={value || 'all'} onValueChange={onValueChange}>
        <SelectTrigger id={label.toLowerCase()} className="truncate">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{placeholder}</SelectItem>
          {options.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
