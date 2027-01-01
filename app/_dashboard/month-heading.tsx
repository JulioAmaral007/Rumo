import { Button } from "@/components/ui/button";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "./month-switcher";

interface MonthHeadingProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** O mês do ciclo do salário em que hoje cai. */
  currentMonth: MonthKey;
}

/** O título da página, direto sobre o mapa, como em Investimentos e Treino: o mês com as setas que o trocam. */
export function MonthHeading({ month, onMonthChange, currentMonth }: MonthHeadingProps) {
  return (
    <div id="mes" className="flex scroll-mt-3 flex-wrap items-center gap-3">
      {/* Um halo da cor do chão separa o nome do mês dos prédios que passam atrás dele. */}
      <MonthSwitcher
        month={month}
        onMonthChange={onMonthChange}
        className="max-sm:w-full [&_h1]:[text-shadow:0_0_10px_var(--route-ground),0_0_20px_var(--route-ground)]"
      />
      {month !== currentMonth && (
        <Button size="sm" variant="soft" onClick={() => onMonthChange(currentMonth)}>
          Mês atual
        </Button>
      )}
    </div>
  );
}
