import { formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";
import type { CategoryStatus } from "@/services/house-summary.service";

import { CATEGORY_META } from "./category";

interface EntryPaceProps {
  pace: Pace;
  /** A categoria escolhida no card, a mesma rua destacada no mapa. */
  status: CategoryStatus;
  /** A fatura do mês na tela ainda não fechou. */
  isOpen: boolean;
}

/** Como está a categoria escolhida contra a meta dela. */
function describeCategory({ category, spent, goal, over }: CategoryStatus, isOpen: boolean): string {
  const { plural } = CATEGORY_META[category];
  const isPlural = category === "installment";
  if (goal === null) return spent === 0 ? `Nada em ${plural.toLowerCase()} neste mês` : `${plural} soma ${formatCurrencyBRL(spent)}`;
  const left = round2(goal - spent);
  if (over > 0) return `${plural} ${isPlural ? "passaram" : "passou"} ${formatCurrencyBRL(over)} da meta`;
  if (left === 0) return `${plural} ${isPlural ? "chegaram" : "chegou"} na meta`;
  return `${isOpen ? "Cabem mais" : "Sobraram"} ${formatCurrencyBRL(left)} em ${plural.toLowerCase()}`;
}

/** O cartão todo (mercado, carne e gasolina) até a fatura fechar, sempre por semana. */
function describeCard({ goal, spent, elapsed, perWeekLeft }: Pace, isOpen: boolean): string {
  const left = round2(goal - spent);
  if (elapsed === 0) return "A fatura ainda não começou.";
  if (left < 0) return `O cartão todo ${isOpen ? "já passou" : "fechou"} ${formatCurrencyBRL(-left)} ${isOpen ? "da" : "acima da"} meta.`;
  if (!isOpen) return "A fatura fechou dentro da meta.";
  if (left === 0) return "A meta do cartão já foi toda usada.";
  if (perWeekLeft === null) return `Ainda cabem ${formatCurrencyBRL(left)} no cartão hoje, o último dia da fatura.`;
  return `Dá para gastar ${formatCurrencyBRL(perWeekLeft)} por semana no cartão até a fatura fechar.`;
}

/** O pé do card de lançar: a categoria escolhida contra a meta e quanto ainda cabe no cartão. */
export function EntryPace({ pace, status, isOpen }: EntryPaceProps) {
  return (
    <div className="flex flex-col gap-1 border-t-[1.5px] border-line pt-3.5">
      <p aria-live="polite" className="text-[17px] leading-[1.2] font-bold tracking-[-0.025em] text-balance text-ink sm:text-[18px]">
        {describeCategory(status, isOpen)}
      </p>
      {pace.goal > 0 && <p className="text-[13px] text-ink">{describeCard(pace, isOpen)}</p>}
    </div>
  );
}
