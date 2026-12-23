import { z } from "zod";

import { isDateValue } from "@/lib/month";
import { SESSION_IDS } from "@/lib/workout/plan";

/** As medidas do corpo, com a chave guardada no banco. A ordem é a do formulário. */
export const MEASURE_KEYS = ["weight", "waist", "hips", "chest", "shoulders", "arm", "thigh", "calf"] as const;

const MAX_VALUE = 1000;
/** Quantas séries de um exercício cabem num dia, e quantas uma ficha pode pedir. */
export const MAX_LOGGED_SETS = 20;
export const MAX_SHEET_SETS = 8;
export const MAX_SHEET_EXERCISES = 20;
export const MAX_NOTE_LENGTH = 200;
export const MAX_EXERCISE_NAME = 60;

const dateSchema = z.string().refine(isDateValue, "Data inválida");
const exerciseIdSchema = z.string().trim().min(1).max(60);
const kgSchema = z.number().min(0, "A carga não pode ser negativa").max(MAX_VALUE, "Carga alta demais");
const repsSchema = z.number().int("Use repetições inteiras").min(0).max(MAX_VALUE, "Repetições demais");
const measureSchema = z.number().positive("Informe um valor maior que zero").max(MAX_VALUE, "Valor alto demais");

const measureKeySchema = z.enum(MEASURE_KEYS);
const dayMeasuresSchema = z.partialRecord(measureKeySchema, measureSchema);

/** Uma série feita: a carga e as repetições (ao menos uma das duas). */
export const setSchema = z
  .object({ kg: kgSchema.nullable(), reps: repsSchema.nullable() })
  .refine((set) => set.kg !== null || set.reps !== null, "Série vazia");

const noteSchema = z.string().trim().min(1).max(MAX_NOTE_LENGTH, "Anotação longa demais");

const setsSchema = z.array(setSchema).max(MAX_LOGGED_SETS, "Séries demais num dia");

/**
 * O que se fez num exercício num dia: as séries, em ordem, e a anotação. Os backups de antes das séries trazem um
 * só par de carga e repetições: vira um registro de uma série.
 */
const logEntrySchema = z.union([
  z
    .object({ sets: setsSchema, note: noteSchema.nullable() })
    .refine((entry) => entry.sets.length > 0 || entry.note !== null, "Registro vazio"),
  z
    .object({ kg: kgSchema.nullable(), reps: repsSchema.nullable() })
    .refine((entry) => entry.kg !== null || entry.reps !== null, "Registro vazio")
    .transform(({ kg, reps }) => ({ sets: [{ kg, reps }], note: null })),
]);

const sheetSchema = z
  .array(z.object({ id: exerciseIdSchema, sets: z.number().int().min(1).max(MAX_SHEET_SETS) }))
  .max(MAX_SHEET_EXERCISES, "Exercícios demais na ficha");

/**
 * A semana e as fichas de quem treina: a ficha de cada dia (de segunda a domingo, `null` é descanso), os exercícios de
 * cada ficha e o nome dos que a pessoa criou. Sem ele, vale o plano do app.
 */
export const workoutPlanSchema = z.object({
  week: z.array(z.enum(SESSION_IDS).nullable()).length(7),
  sheets: z.object({ pu: sheetSchema, pl: sheetSchema, pe: sheetSchema, cp: sheetSchema }),
  custom: z.record(exerciseIdSchema, z.string().trim().min(1).max(MAX_EXERCISE_NAME)),
});

/** O que há guardado: por exercício e por dia, as séries; por dia, as medidas do corpo; e a semana com as fichas. */
export const workoutSchema = z.object({
  logs: z.record(exerciseIdSchema, z.record(dateSchema, logEntrySchema)).default({}),
  measures: z
    .record(
      dateSchema,
      dayMeasuresSchema.refine((values) => Object.keys(values).length > 0, "Dia sem medidas")
    )
    .default({}),
  /** Ausente num backup antigo: importar mantém a semana e as fichas atuais. `null` é o plano do app. */
  plan: workoutPlanSchema.nullable().optional(),
});

export const EMPTY_WORKOUT: z.infer<typeof workoutSchema> = { logs: {}, measures: {} };

export const logEntryInputSchema = z.object({
  exercise: exerciseIdSchema,
  date: dateSchema,
  /** Todas as séries do dia; vazio e sem anotação apaga o registro. */
  sets: setsSchema,
  note: z
    .string()
    .trim()
    .max(MAX_NOTE_LENGTH, "Anotação longa demais")
    .transform((value) => value || null)
    .nullable(),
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
