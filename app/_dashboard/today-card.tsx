import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel, monthName, parseMonthKey } from "@/lib/month";
import { getSalaryMap } from "@/lib/salary-map";
import { capitalize, cn, formatCurrencyBRL } from "@/lib/utils";
import type { SalaryRoute } from "@/services/salary-route.service";
import type { CycleEarnings } from "@/types/income";

import { EarningForm } from "./earning-form";
import { FutureDay } from "./future-day";

interface TodayCardProps {
  route: SalaryRoute;
  earnings: CycleEarnings;
  /** O dia aberto: hoje, a menos que se tenha escolhido outro na data do card. */
  selectedDate: string;
  /** Se o dia aberto foi escolhido na faixa: num mês que ainda vem, só aí há um dia a mostrar. */
  onSelectDate: (date: string) => void;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  /** É com ele que as horas lançadas viram o valor do dia. */
  hourlyRate: number;
  /** A jornada combinada: a meta do cronômetro. */
  hoursPerDay: number;
  /** Abre a janela de folgas, no próximo dia livre ou com o período começando em `date`. */
  onPlanTimeOff: () => void;
  onPlanTimeOffFrom: (date: string) => void;
  className?: string;
}

interface Headline {
  label: string;
  title: string;
  detail: string;
}

/** Onde o salário está no caminho das contas. */
function describeNextStop({ nextStop, stops, bills, earned, coveredOn }: SalaryRoute, earnings: CycleEarnings, today: string): Headline {
  if (stops.length === 0) {
    return { label: "Caminho livre", title: "Sem contas", detail: `Nenhuma conta em ${monthName(earnings.month)}${earnings.end < today ? "." : ": tudo o que entrar é sobra."}` };
  }
  if (earnings.isUnknown) {
    return { label: "Contas do mês", title: formatCurrencyBRL(bills), detail: "Lance os dias para ver até onde o salário chegou." };
  }
  if (!nextStop) {
    const since = coveredOn ? `Desde ${dayMonthLabel(coveredOn)}. ` : "";
    return {
      label: "O salário já passou por todas",
      title: "Contas pagas",
      detail: `${since}${earnings.end < today ? "O resto foi sobra." : "O que entrar agora é sobra."}`,
    };
  }
  if (earnings.end < today) {
    return { label: "Parou antes de", title: nextStop.name, detail: `Faltaram ${formatCurrencyBRL(bills - earned)} para todas as contas.` };
  }
  return {
    label: "Próxima parada",
    title: nextStop.name,
    detail: `Faltam ${formatCurrencyBRL(nextStop.missing)}, ou ${formatHours(nextStop.minutes)} de trabalho.`,
  };
}

function describeMonthAhead({ bills, coveredOn, daysToCover, daysAhead }: SalaryRoute, { month }: CycleEarnings): [string, string] {
  const title = `${capitalize(monthName(month))} tem ${daysAhead} ${daysAhead === 1 ? "dia" : "dias"} de trabalho.`;
  if (bills === 0) return [title, "Ainda não há contas neste mês."];
  const total = `As contas somam ${formatCurrencyBRL(bills)}`;
  if (!coveredOn || daysToCover === null) return [title, `${total} e não ficam cobertas neste ritmo.`];
  return [title, `${total} e ficam cobertas em ${dayMonthLabel(coveredOn)}, no ${daysToCover}º dia.`];
}

function Heading({ label, title, detail }: Headline) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[15px] font-medium text-ink">{label}</p>
      <h2 className="line-clamp-2 text-[clamp(30px,8vw,40px)] leading-none font-bold tracking-[-0.045em] text-balance break-words text-ink">
        {title}
      </h2>
      {detail && <p className="mt-0.5 text-[15px] font-medium text-pretty text-ink">{detail}</p>}
    </div>
  );
}

/**
 * O cartão lima, sobre o mapa: a próxima conta que o salário alcança e, embaixo, o lançamento do dia, a ação mais
 * frequente do app. É o formulário de qualquer dia do ciclo (a data troca o dia). Num mês que ainda
 * vem, conta o que o espera.
 */
export function TodayCard(props: TodayCardProps) {
  const { route, earnings, selectedDate, onSelectDate, today, hourlyRate, hoursPerDay, className } = props;
  const selected = earnings.days.find((day) => day.date === selectedDate);
  const isAhead = earnings.start > today;
  const { monthIndex } = parseMonthKey(earnings.month);
  const [aheadTitle, aheadDetail] = describeMonthAhead(route, earnings);

  return (
    <Card
      id="hoje"
      aria-label={selectedDate === today ? "Lançar hoje" : isAhead ? "O mês que vem pela frente" : "Dia escolhido"}
      className={cn("lime-scope flex flex-col gap-4 bg-lime text-ink shadow-float sm:p-7 xl:p-7", className)}
    >
      <Heading
        {...(isAhead
          ? { label: "Mapa do mês", title: getSalaryMap(monthIndex).name, detail: "" }
          : describeNextStop(route, earnings, today))}
      />

      <div className="flex flex-col gap-4 border-t-[1.5px] border-line pt-4">
        {!isAhead && (
          <div className="flex">
            <DatePicker variant="inline" value={selectedDate} onChange={onSelectDate} min={earnings.start} max={earnings.end} />
          </div>
        )}
        {isAhead ? (
          <div className="flex flex-col gap-2">
            <p className="text-[19px] leading-[1.25] font-bold tracking-[-0.025em] text-ink">{aheadTitle}</p>
            <p className="text-[15px] font-medium text-pretty text-ink">{aheadDetail}</p>
          </div>
        ) : selected && selected.date <= today ? (
          // A `key` recomeça o formulário ao trocar de dia ou quando o que está salvo muda.
          <EarningForm
            key={`${selected.date}:${selected.amount ?? ""}:${selected.hours?.morning}:${selected.hours?.afternoon}`}
            day={selected}
            today={today}
            earnings={earnings}
            hourlyRate={hourlyRate}
            hoursPerDay={hoursPerDay}
          />
        ) : selected ? (
          <FutureDay key={selected.date} day={selected} today={today} onPlanTimeOff={props.onPlanTimeOffFrom} />
        ) : null}
        {earnings.end >= today && (
          <button
            type="button"
            onClick={props.onPlanTimeOff}
            className="-my-2.5 min-h-11 cursor-pointer self-start text-[14px] font-medium text-ink underline underline-offset-[3px] hover:opacity-80"
          >
            Planejar folgas
          </button>
        )}
      </div>
    </Card>
  );
}
