import { formatDecimal } from "@/lib/decimal";
import type { MeasureKey } from "@/types/workout";

/** "+2,5" ou "−1": a mudança entre dois valores, sempre com o sinal. */
export function formatDelta(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : "−"}${formatDecimal(Math.abs(rounded), 2)}`;
}

/** As medidas do corpo na ordem da tabela, com onde tirar cada uma. */
export const MEASURES: readonly { key: MeasureKey; label: string; unit: "kg" | "cm"; where: string }[] = [
  { key: "weight", label: "Peso", unit: "kg", where: "De manhã, antes de comer, sempre na mesma balança." },
  { key: "arm", label: "Braço", unit: "cm", where: "No ponto mais grosso, contraído. Meça sempre o mesmo lado." },
  { key: "chest", label: "Peito", unit: "cm", where: "Na linha dos mamilos, depois de soltar o ar." },
  { key: "shoulders", label: "Ombros", unit: "cm", where: "Na volta mais larga, por cima dos ombros, braços soltos." },
  { key: "waist", label: "Cintura", unit: "cm", where: "Na altura do umbigo, sem encolher a barriga." },
  { key: "hips", label: "Quadril", unit: "cm", where: "No ponto mais largo, com os pés juntos." },
  { key: "thigh", label: "Coxa", unit: "cm", where: "No meio, entre o quadril e o joelho." },
  { key: "calf", label: "Panturrilha", unit: "cm", where: "No ponto mais grosso, em pé." },
];
