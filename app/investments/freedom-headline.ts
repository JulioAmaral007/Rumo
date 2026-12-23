/** O título da escada do "Viver de renda": quantas contas em quanto tempo. */
import { capitalize } from "@/lib/utils";
import type { FreedomStep } from "@/services/financial-freedom.service";

import { spellCount } from "./asset-format";
import { formatDuration } from "./freedom-ladder";

const ORDINALS = ["primeira", "segunda", "terceira", "quarta", "quinta", "sexta", "sétima", "oitava", "nona", "décima"];

const ordinal = (position: number) => ORDINALS[position - 1] ?? `${position}ª`;

/**
 * Com uma conta que pesa mais da metade da meta, o título separa as outras dela ("Seis contas em 15 anos, a sétima
 * em 42"); sem, diz em quanto tempo vêm todas.
 */
export function describeLadder(steps: FreedomStep[], hasHeaviest: boolean): string {
  const last = steps.at(-1);
  if (!last) return "Conta por conta";
  if (last.time.kind === "reached") return "A renda já paga todas as contas";
  if (last.time.kind !== "months") return "Conta por conta até viver de renda";

  const count = steps.length;
  const previous = steps.at(-2);
  if (hasHeaviest && previous && previous.time.kind !== "too-long" && previous.time.kind !== "no-input") {
    const others = `${capitalize(spellCount(count - 1, true))} ${count - 1 === 1 ? "conta" : "contas"}`;
    const when = previous.time.kind === "reached" ? "já pagas" : `em ${formatDuration(previous.time.months)}`;
    return `${others} ${when}, a ${ordinal(count)} em ${formatDuration(last.time.months)}`;
  }
  return count === 1
    ? `A conta se paga em ${formatDuration(last.time.months)}`
    : `Todas as ${spellCount(count, true)} contas em ${formatDuration(last.time.months)}`;
}
