import { dayMonthLabel } from "@/lib/month";
import { formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";

interface EntryPaceProps {
  pace: Pace;
  /** A fatura do mês na tela ainda não fechou. */
  isOpen: boolean;
  /** O último dia da fatura ("YYYY-MM-DD"). */
  cycleEnd: string;
}

const DAILY = "mercado, gasolina e carne";

function describe({ pace, isOpen, cycleEnd }: EntryPaceProps): { title: string; detail: string } {
  const { goal, spent, elapsed, perWeekLeft } = pace;
  const left = round2(goal - spent);
  const end = dayMonthLabel(cycleEnd);

  if (elapsed === 0) {
    return { title: "A fatura ainda não começou", detail: `A meta de ${DAILY} é de ${formatCurrencyBRL(goal)}.` };
  }
  if (left < 0) {
    return {
      title: isOpen ? "A meta do cartão já estourou" : "A fatura fechou acima da meta",
      detail: `Passou ${formatCurrencyBRL(-left)} dos ${formatCurrencyBRL(goal)} para ${DAILY}.`,
    };
  }
  if (!isOpen) {
    return {
      title: "A fatura fechou dentro da meta",
      detail: `Sobraram ${formatCurrencyBRL(left)} dos ${formatCurrencyBRL(goal)} para ${DAILY}.`,
    };
  }
  return {
    title:
      left === 0
        ? "A meta do cartão já foi toda usada"
        : perWeekLeft === null
          ? `Ainda cabem ${formatCurrencyBRL(left)} hoje, o último dia da fatura`
          : `Dá para gastar ${formatCurrencyBRL(perWeekLeft)} por semana até a fatura fechar`,
    detail: `Ainda cabem ${formatCurrencyBRL(left)} na meta de ${formatCurrencyBRL(goal)} para ${DAILY}, até ${end}.`,
  };
}

/** O pé do card de lançar: quanto ainda cabe no cartão até fechar, por semana. Sem metas, nada. */
export function EntryPace({ pace, isOpen, cycleEnd }: EntryPaceProps) {
  if (pace.goal <= 0) return null;
  const { title, detail } = describe({ pace, isOpen, cycleEnd });

  return (
    <div className="mt-auto flex flex-col gap-2 border-t-[1.5px] border-line pt-3.5">
      <p className="text-[16px] leading-[1.2] font-bold tracking-[-0.02em] text-balance text-ink sm:text-[17px]">{title}</p>
      <div aria-hidden className="h-2.5 flex-none overflow-hidden rounded-full bg-raised">
        <span
          className="motion-size block h-full rounded-full bg-ink"
          style={{ width: `${Math.min(100, (pace.spent / pace.goal) * 100)}%` }}
        />
      </div>
      {/* No card estreito do notebook pequeno não há altura para a segunda frase. */}
      <p className="text-[13px] text-ink lg:@max-[20rem]:sr-only">{detail}</p>
    </div>
  );
}
