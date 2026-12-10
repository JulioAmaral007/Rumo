import { z } from "zod";

/** Bem acima de uma carteira grande (centenas de operações dão uns 60 mil caracteres), e longe de um abuso. */
export const MAX_PROMPT_LENGTH = 200_000;

/** O corpo de `POST /api/analysis`: o prompt já montado no navegador, com os dados de hoje. */
export const analysisRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(MAX_PROMPT_LENGTH),
});

export type AnalysisRequest = z.infer<typeof analysisRequestSchema>;

/**
 * Cada linha da resposta (NDJSON): pedaços do texto enquanto ele chega e, no fim, como terminou. `incomplete` é a
 * resposta cortada pelo limite de tamanho.
 */
export const analysisStreamEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done"), status: z.enum(["completed", "incomplete"]) }),
  z.object({ type: z.literal("error") }),
]);

export type AnalysisStreamEvent = z.infer<typeof analysisStreamEventSchema>;
