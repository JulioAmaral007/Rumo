import { formatDecimal } from "@/lib/decimal";
import type { MeasureKey } from "@/types/workout";

/** "42,5 kg". */
export function formatKg(value: number): string {
  return `${formatDecimal(value, 2)} kg`;
}

/** "+2,5" ou "−1": a mudança entre dois valores, sempre com o sinal. */
export function formatDelta(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : "−"}${formatDecimal(Math.abs(rounded), 2)}`;
}

/**
 * As medidas que ficaram guardadas mas não aparecem mais (para ganho de massa o quadril não diz nada). O formulário
 * as mantém como estão no dia, em vez de apagá-las ao salvar.
 */
export const HIDDEN_MEASURE_KEYS: readonly MeasureKey[] = ["hips"];

/** O que cada medida do corpo é, para o formulário e os gráficos. */
export const MEASURES: readonly { key: MeasureKey; label: string; unit: "kg" | "cm"; step: string }[] = [
  { key: "weight", label: "Peso", unit: "kg", step: "0.1" },
  { key: "waist", label: "Cintura", unit: "cm", step: "0.5" },
  { key: "chest", label: "Peitoral", unit: "cm", step: "0.5" },
  { key: "shoulders", label: "Ombros", unit: "cm", step: "0.5" },
  { key: "arm", label: "Braço", unit: "cm", step: "0.5" },
  { key: "thigh", label: "Coxa", unit: "cm", step: "0.5" },
  { key: "calf", label: "Panturrilha", unit: "cm", step: "0.5" },
];
