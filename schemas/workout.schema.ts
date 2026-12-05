import { z } from "zod";

import { isDateValue } from "@/lib/month";

/** As medidas do corpo, com a chave guardada no banco. A ordem é a do formulário. */
export const MEASURE_KEYS = ["weight", "waist", "hips", "chest", "shoulders", "arm", "thigh", "calf"] as const;

const MAX_VALUE = 1000;

const dateSchema = z.string().refine(isDateValue, "Data inválida");
const exerciseIdSchema = z.string().trim().min(1).max(60);
const kgSchema = z.number().min(0, "A carga não pode ser negativa").max(MAX_VALUE, "Carga alta demais");
const repsSchema = z.number().int("Use repetições inteiras").min(0).max(MAX_VALUE, "Repetições demais");
const measureSchema = z.number().positive("Informe um valor maior que zero").max(MAX_VALUE, "Valor alto demais");

const measureKeySchema = z.enum(MEASURE_KEYS);
const dayMeasuresSchema = z.partialRecord(measureKeySchema, measureSchema);

const logEntrySchema = z
  .object({ kg: kgSchema.nullable(), reps: repsSchema.nullable() })
  .refine((entry) => entry.kg !== null || entry.reps !== null, "Registro vazio");

/** O que há guardado: por exercício e por dia, a carga e as repetições; por dia, as medidas do corpo. */
export const workoutSchema = z.object({
  logs: z.record(exerciseIdSchema, z.record(dateSchema, logEntrySchema)).default({}),
  measures: z
    .record(
      dateSchema,
      dayMeasuresSchema.refine((values) => Object.keys(values).length > 0, "Dia sem medidas")
    )
    .default({}),
});

export const EMPTY_WORKOUT: z.infer<typeof workoutSchema> = { logs: {}, measures: {} };

export const logEntryInputSchema = z.object({
  exercise: exerciseIdSchema,
  date: dateSchema,
  kg: kgSchema.nullable(),
  reps: repsSchema.nullable(),
});

export type LogEntryInput = z.infer<typeof logEntryInputSchema>;

export const measuresInputSchema = z.object({
  date: dateSchema,
  /** Só as medidas informadas; as que ficam de fora são apagadas do dia. */
  values: dayMeasuresSchema,
});

export type MeasuresInput = z.infer<typeof measuresInputSchema>;

/**
 * O backup do antigo app Treino (`treino-backup-*.json`): cargas e medidas por data, tudo em texto. Só o que dá para
 * ler vira dado; o resto é descartado, sem recusar o arquivo.
 */
export const legacyBackupSchema = z.object({
  app: z.literal("treino"),
  loads: z.record(z.string(), z.unknown()).default({}),
  measures: z.record(z.string(), z.unknown()).default({}),
});
