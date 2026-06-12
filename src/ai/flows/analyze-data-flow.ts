'use server';
/**
 * @fileOverview An AI flow for analyzing raw material data.
 *
 * - analyzeData - A function that takes filtered data and returns an AI-generated analysis.
 * - AnalyzeDataInput - The input type for the analyzeData function.
 * - AnalyzeDataOutput - The return type for the analyzeData function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const AnalyzeDataInputSchema = z.object({
  data: z
    .string()
    .describe('Un string JSON que representa un array de objetos de datos de materias primas.'),
  filters: z
    .string()
    .describe('Un string JSON que representa los filtros actualmente activos aplicados a los datos.'),
});
export type AnalyzeDataInput = z.infer<typeof AnalyzeDataInputSchema>;

const AnalyzeDataOutputSchema = z.object({
  summary: z
    .string()
    .describe('Un resumen breve y de alto nivel de un párrafo sobre el análisis de datos.'),
  key_observations: z
    .array(z.string())
    .describe('Una lista de 3 a 5 observaciones, tendencias o anomalías clave encontradas en los datos.'),
});
export type AnalyzeDataOutput = z.infer<typeof AnalyzeDataOutputSchema>;

export async function analyzeData(input: AnalyzeDataInput): Promise<AnalyzeDataOutput> {
  const parsedData = JSON.parse(input.data);
  if (parsedData.length < 5) {
    return {
      summary: "No hay suficientes datos para proporcionar un análisis significativo. Por favor, amplía tus filtros o sube un conjunto de datos más grande.",
      key_observations: ["Se recomiendan al menos 5 puntos de datos para un análisis básico."]
    }
  }

  return analyzeDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeDataPrompt',
  input: { schema: AnalyzeDataInputSchema },
  output: { schema: AnalyzeDataOutputSchema },
  prompt: `Eres un experto analista de datos especializado en control de calidad de materias primas agrícolas.
Tu tarea es analizar un conjunto de datos de muestras de materias primas y proporcionar un resumen conciso y revelador.
Responde siempre en español.

Los datos se proporcionan como una cadena JSON. Los filtros actualmente activos también se proporcionan como una cadena JSON, lo que da contexto a la vista actual del usuario.

Basado en los datos y filtros, identifica tendencias clave, patrones significativos, valores atípicos o inconsistencias. Por ejemplo, compara proveedores, busca variaciones a lo largo del tiempo o verifica correlaciones entre parámetros.
Si se filtra un producto, centra tu análisis en él. Si otros filtros como cliente o proveedor están activos, incorpóralo a tu análisis.

Sé específico. Menciona productos, proveedores, orígenes y rangos de fechas si son relevantes para tus hallazgos.
Mantén tus observaciones concisas e impactantes.

Los datos a analizar están a continuación:
Datos: {{{data}}}

El usuario está filtrando actualmente por:
Filtros Activos: {{{filters}}}
`,
});

const analyzeDataFlow = ai.defineFlow(
  {
    name: 'analyzeDataFlow',
    inputSchema: AnalyzeDataInputSchema,
    outputSchema: AnalyzeDataOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
