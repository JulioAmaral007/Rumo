import { ChevronLeft, ChevronRight } from "lucide-react";

import { monthName, parseMonthKey, shiftMonth } from "@/lib/month";
import { capitalize, cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

interface MonthSwitcherProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  className?: string;
}

const ARROW =
  "flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full bg-surface text-ink transition-colors hover:bg-raised";

/** O título da página: o mês na tela, seguido das setas que o trocam. */
export function MonthSwitcher({ month, onMonthChange, className }: MonthSwitcherProps) {
  const { year } = parseMonthKey(month);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {/* A largura mínima segura as setas no lugar enquanto o nome do mês muda. */}
      <h1
        aria-live="polite"
        className="min-w-0 text-[clamp(25px,7.2vw,36px)] leading-[1.05] font-bold tracking-[-0.04em] whitespace-nowrap text-ink sm:min-w-[7.1em]"
      >
        <span key={month} className="inline-block animate-rise">
          {capitalize(monthName(month))}
        </span>{" "}
        <span className="font-medium text-faint">{year}</span>
      </h1>
      <div className="ml-auto flex gap-1.5">
        <button type="button" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Mês anterior" className={ARROW}>
          <ChevronLeft className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Próximo mês" className={ARROW}>
          <ChevronRight className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
