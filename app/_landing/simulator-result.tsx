import { cn } from "@/lib/utils";
import { dayMonthLabel, weekdayOfDate } from "@/lib/month";
import type { SimulatorDay, SimulatorDayStatus, SimulatorResult } from "@/services/landing-simulator.service";

import { PANEL, PANEL_TITLE, formatWhole } from "./landing-ui";

const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex"] as const;

const DAY_CLASS: Record<SimulatorDayStatus, string> = {
  bills: "bg-accent text-on-ink",
  split: "bg-[linear-gradient(to_top,var(--accent)_45%,var(--lime)_45%)] text-on-lime",
  yours: "bg-lime text-on-lime",
  holiday: "border-2 border-dashed border-track text-faint",
};

function DayCell({ day }: { day: SimulatorDay }) {
  return (
    <div
      className={cn(
        "flex h-[60px] flex-col rounded-[12px] px-2 py-1.5 text-[15px] font-bold leading-[1.15] transition-colors sm:h-[78px] sm:rounded-[14px] sm:px-3 sm:py-2 sm:text-[17px]",
        DAY_CLASS[day.status]
      )}
    >
      <span>{Number(day.date.slice(8))}</span>
      {day.holiday && <span className="truncate text-[11px] font-medium sm:text-[12.5px]">{day.holiday}</span>}
    </div>
  );
}

function getMessage(result: SimulatorResult): { title: string; detail: string } {
  if (result.coverDate === null) {
    const hours = result.missingHours.toLocaleString("pt-BR");
    return {
      title: "Neste ritmo, dezembro não paga as contas",
      detail: `Faltam ${hours} ${result.missingHours === 1 ? "hora" : "horas"} de trabalho para fechar o mês.`,
    };
  }
  if (result.daysLeft === 0) {
    return { title: "Dezembro quase todo vai para as contas", detail: `As contas só fecham em ${dayMonthLabel(result.coverDate)}.` };
  }
  return {
    title: `Até ${dayMonthLabel(result.coverDate)} você trabalha para as contas. Depois, para você.`,
    detail: `São ${result.daysLeft} ${result.daysLeft === 1 ? "dia" : "dias"} de trabalho que ficam com você.`,
  };
}

interface SimulatorResultPanelProps {
  result: SimulatorResult;
  bills: number;
}

/** A sobra do mês de exemplo, a frase e o calendário: o que é das contas e o que fica com a pessoa. */
export function SimulatorResultPanel({ result, bills }: SimulatorResultPanelProps) {
  const isShort = result.surplus < 0;
  const message = getMessage(result);
  const blanks = result.days[0] ? weekdayOfDate(result.days[0].date) - 1 : 0;

  return (
    <div className={cn(PANEL, "grid gap-9 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
      <div className="flex flex-col gap-2.5" aria-live="polite">
        <span className="text-[15px] font-medium text-muted">{isShort ? "Vai faltar em dezembro" : "Deve sobrar em dezembro"}</span>
        <div className={cn("flex items-baseline gap-2 leading-[0.95]", isShort && "text-bad")}>
          <span className="text-[23px] font-semibold text-muted">R$</span>
          <span className="money text-[52px] font-bold tracking-[-0.055em] sm:text-[68px] xl:text-[72px]">
            {Math.round(Math.abs(result.surplus)).toLocaleString("pt-BR")}
          </span>
        </div>
        <span className="text-[15px] text-muted">
          Entram {formatWhole(result.income)} em {result.workDays} dias úteis e saem {formatWhole(bills)}.
        </span>
        <div className="mt-auto flex flex-col gap-2.5 pt-9">
          <h2 className={PANEL_TITLE}>{message.title}</h2>
          <span className="text-[15px] text-muted">{message.detail}</span>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="grid grid-cols-5 gap-1.5" aria-hidden>
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="pb-0.5 text-center text-[13px] text-muted">
              {weekday}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, index) => (
            <span key={index} />
          ))}
          {result.days.map((day) => (
            <DayCell key={day.date} day={day} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-muted">
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-3.5 w-3.5 rounded-[5px] bg-accent" />
            vai para as contas
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-3.5 w-3.5 rounded-[5px] bg-lime" />
            fica com você
          </span>
        </div>
      </div>
    </div>
  );
}
