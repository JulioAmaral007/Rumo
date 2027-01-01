import { memo } from "react";

import { BigMoney } from "@/components/ui/big-money";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";
import type { HouseMonth } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

function Figure({ value, label, isBad = false }: { value: number; label: string; isBad?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className={cn("money text-[20px] leading-[1.15] font-bold whitespace-nowrap @3xl:text-[23px]", isBad ? "text-bad" : "text-ink")}>
        {isBad && "▲ "}
        {formatCurrencyBRL(value)}
      </span>
      <span className="text-[13px] leading-[1.3] text-muted">{label}</span>
    </div>
  );
}

function describeCard({ goal, spent }: Pace, isOpen: boolean): { value: number; label: string; isBad?: boolean } {
  const left = round2(goal - spent);
  if (left < 0) return { value: -left, label: isOpen ? "passou no cartão" : "a mais no cartão", isBad: true };
  return { value: left, label: isOpen ? "cabem no cartão" : "sobraram no cartão" };
}

interface ShareSummaryProps {
  month: MonthKey;
  summary: HouseMonth;
  pace: Pace;
  isOpen: boolean;
  className?: string;
}

/** Quanto cada um paga no mês, de onde sai a conta e como ler as ruas do mapa. */
export const ShareSummary = memo(function ShareSummary({ month, summary, pace, isOpen, className }: ShareSummaryProps) {
  const { total, incomes, incomeTotal, share } = summary;
  const paying = incomes.filter((line) => (line.value ?? 0) > 0);
  const incomeLabel = paying.length === 1 ? `${paying[0]?.bill.name} paga` : "as entradas pagam";
  const isUnderway = isOpen && pace.elapsed > 0 && pace.elapsed < pace.days;

  return (
    <section
      aria-label={`Cada um paga em ${monthName(month)}`}
      className={cn("@container rounded-[24px] bg-surface px-[18px] py-5 shadow-float sm:px-7", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-7 gap-y-4">
        <div className="flex flex-col gap-1.5 @max-xl:w-full">
          <h2 className="text-[14px] font-medium text-muted">Cada um paga em {monthName(month)}</h2>
          <p className="text-[clamp(40px,11vw,50px)] leading-[0.95] font-bold tracking-[-0.05em] text-ink">
            <BigMoney value={share} />
          </p>
        </div>
        <Figure value={total} label="a casa custa" />
        {incomeTotal > 0 && <Figure value={incomeTotal} label={incomeLabel} />}
        {pace.goal > 0 && <Figure {...describeCard(pace, isOpen)} />}
      </div>
      <p className="mt-3.5 border-t border-line pt-3 text-[12.5px] leading-[1.4] text-muted">
        {total === 0 && "Ainda não há contas neste mês: adicione a primeira em Contas da casa. "}
        Cada rua do mapa é a meta do mês e enche a cada compra; o que segue além do marcador passou da meta.
        {isUnderway && ` O traço é onde ela deveria estar hoje, ${pace.elapsed}º dos ${pace.days} dias da fatura.`}
      </p>
    </section>
  );
});
