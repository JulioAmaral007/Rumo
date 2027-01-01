import { TriangleAlert } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel, monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { SalaryRoute } from "@/services/salary-route.service";
import type { CycleEarnings, CycleHours } from "@/types/income";

interface ArrivalBarProps {
  route: SalaryRoute;
  earnings: CycleEarnings;
  hours: CycleHours;
  /** O que um dia normal rende. */
  dailyPlan: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  /** Abre o lançamento de um dia que ficou sem horas. */
  onLogDay: (date: string) => void;
  className?: string;
}

interface FactProps {
  label: string;
  value: string;
  detail: string;
  children?: React.ReactNode;
}

function Fact({ label, value, detail, children }: FactProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="money text-[17px] font-bold text-ink sm:text-[18px]">{value}</dd>
      <dd className="text-[12.5px] text-faint">{detail}</dd>
      {children}
    </div>
  );
}

/** "Abaixo do plano", "Horas acima": onde se está contra o plano. */
function side(difference: number): string {
  return difference < 0 ? "abaixo" : "acima";
}

/** O ciclo até aqui: o que já entrou, o que falta lançar e a distância do plano, em dinheiro e em horas. */
function CycleFacts({ earnings, hours, dailyPlan, today, onLogDay }: Omit<ArrivalBarProps, "route" | "className">) {
  const { days, total, forecast, plan, average, workedDays, openDays } = earnings;
  const gap = round2(forecast - plan);
  // O dia mais antigo que já passou sem lançamento: é por ele que se começa.
  const pending = days.filter((day) => day.amount === null && day.planned > 0 && day.date < today);

  return (
    <dl className="grid grid-cols-2 gap-x-7 gap-y-4 border-t border-line pt-4 sm:grid-cols-3 min-[50rem]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(5,auto)] xl:gap-x-5 min-[85rem]:border-t-0 min-[85rem]:border-l min-[85rem]:flex-1 min-[85rem]:pt-0 min-[85rem]:pl-5">
      <Fact
        label="Já ganhou"
        value={formatCurrencyBRL(total)}
        detail={`em ${workedDays} ${workedDays === 1 ? "dia lançado" : "dias lançados"}${hours.logged > 0 ? `, ${formatHours(hours.logged)}` : ""}`}
      />
      <Fact label="Média por dia" value={formatCurrencyBRL(average)} detail={`o plano é ${formatCurrencyBRL(dailyPlan)}`} />
      <Fact
        label="Falta lançar"
        value={formatCurrencyBRL(Math.max(round2(forecast - total), 0))}
        detail={`em ${openDays} ${openDays === 1 ? "dia útil" : "dias úteis"}`}
      >
        {pending.length > 0 && (
          <button
            type="button"
            onClick={() => onLogDay(pending[0].date)}
            className="relative flex cursor-pointer items-center gap-1.5 self-start text-left text-[12.5px] font-semibold text-bad after:absolute after:-inset-2 hover:underline"
          >
            <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
            {pending.length === 1 ? "1 já passou" : `${pending.length} já passaram`} · lançar
          </button>
        )}
      </Fact>
      <Fact
        label={gap === 0 ? "No plano" : `${capitalize(side(gap))} do plano`}
        value={formatCurrencyBRL(Math.abs(gap))}
        detail={`plano de ${formatCurrencyBRL(plan)}`}
      />
      <Fact
        label={hours.difference === 0 ? "Horas no plano" : `Horas ${side(hours.difference)}`}
        value={formatHours(Math.abs(hours.difference))}
        detail={`plano de ${formatHours(hours.planned)}`}
      />
    </dl>
  );
}

/** Quanto sobra na chegada, o número principal da página, e o ciclo até aqui. */
export function ArrivalBar(props: ArrivalBarProps) {
  const { route, earnings, today, className } = props;
  const { leftover, bills } = route;
  const { month, start, end, isUnknown } = earnings;
  const isClosed = end < today;

  if (isUnknown) {
    return (
      <section className={cn("flex flex-col gap-1 rounded-[24px] bg-surface px-5 py-4 shadow-float sm:px-7 sm:py-5", className)}>
        <h2 className="text-[17px] font-bold text-ink">Sem salário lançado em {monthName(month)}</h2>
        <p className="text-[14px] text-muted">
          Escolha o dia no card verde para lançar as horas.
          {bills > 0 && (
            <>
              {" "}
              As contas do mês somam <span className="money font-semibold text-ink">{formatCurrencyBRL(bills)}</span>.
            </>
          )}
        </p>
      </section>
    );
  }

  const isShort = leftover < 0;
  const headline = isClosed
    ? `${isShort ? "Faltou" : "Sobrou"} na chegada, em ${dayMonthLabel(end)}`
    : `${isShort ? "Falta" : "Sobra"} na chegada, em ${dayMonthLabel(end)}`;

  return (
    <section
      id="resumo"
      className={cn(
        "flex flex-col gap-4 rounded-[24px] bg-surface px-5 py-4 shadow-float sm:px-7 sm:py-5 min-[85rem]:flex-row min-[85rem]:items-center min-[85rem]:gap-5",
        className
      )}
    >
      <div className="flex flex-none flex-col gap-1.5">
        <h2 className="text-[14px] leading-[1.3] text-muted">{headline}</h2>
        <p className={cn("text-[clamp(38px,9vw,50px)] leading-none font-bold tracking-[-0.05em]", isShort ? "text-bad" : "text-ink")}>
          <BigMoney value={Math.abs(leftover)} />
        </p>
      </div>
      {/* Num mês que ainda vem, nada disso começou. */}
      {start <= today && (
        <CycleFacts earnings={earnings} hours={props.hours} dailyPlan={props.dailyPlan} today={today} onLogDay={props.onLogDay} />
      )}
    </section>
  );
}
