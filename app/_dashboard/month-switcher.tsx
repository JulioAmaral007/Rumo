import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { monthName, parseMonthKey, shiftMonth } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

interface MonthSwitcherProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** O título de uma página de cards, mais baixo que o do topo do painel (`/investments`). */
  compact?: boolean;
  className?: string;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** O título da página: o mês na tela, com as setas que o trocam. */
export function MonthSwitcher({ month, onMonthChange, compact = false, className }: MonthSwitcherProps) {
  const { year } = parseMonthKey(month);

  return (
    // No celular o seletor fica no meio da tela; o teto de largura não deixa as setas irem para as bordas.
    <div
      data-month-switcher
      className={cn(
        "mx-auto flex w-full max-w-[20rem] items-center gap-2 sm:mx-0 sm:w-auto sm:max-w-none sm:gap-3",
        className
      )}
    >
      <Button variant="outline" size="icon" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Mês anterior">
        <ChevronLeft className="h-5 w-5" />
      </Button>
      {/* A largura mínima segura as setas no lugar enquanto o nome do mês muda. */}
      <h1
        aria-live="polite"
        className={cn(
          "display flex min-w-0 flex-1 flex-col items-center leading-none tracking-[-0.045em] text-ink sm:min-w-[7.1em] sm:flex-none sm:flex-row sm:justify-center sm:gap-x-[0.25em]",
          compact ? "text-[clamp(30px,8vw,36px)] sm:text-[clamp(34px,4vw,44px)]" : "text-[clamp(34px,10vw,48px)] sm:text-[clamp(40px,5.8vw,76px)]"
        )}
      >
        <span key={month} className="animate-rise">
          {capitalize(monthName(month))}
        </span>
        <span className="text-[0.55em] font-medium text-faint sm:text-[1em]">{year}</span>
      </h1>
      <Button variant="outline" size="icon" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Próximo mês">
        <ChevronRight className="h-5 w-5" />
      </Button>
    </div>
  );
}
