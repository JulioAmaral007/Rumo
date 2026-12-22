import { MAX_DAY_MINUTES, formatHours } from "@/lib/hours";
import { dayMonthLabel } from "@/lib/month";
import { formatCurrencyBRL, round2 } from "@/lib/utils";
import type { CatchUp, CycleEarnings, CycleRecovery } from "@/types/income";

interface CalendarLegendProps {
  earnings: CycleEarnings;
  recovery: CycleRecovery;
  catchUp: CatchUp | null;
  hoursPerDay: number;
}

/** Diz em números se o excedente está dando conta dos dias que ficaram abaixo. */
function recoveryText({ lost, recovered, surplus }: CycleRecovery): string {
  const missing = round2(lost - recovered);
  const total = `${formatCurrencyBRL(recovered)} de ${formatCurrencyBRL(lost)}`;
  if (missing > 0) return `Recuperado ${total} dos dias abaixo do normal. Faltam ${formatCurrencyBRL(missing)}.`;
  const extra = surplus > 0 ? ` Ainda sobram ${formatCurrencyBRL(surplus)} de extra.` : "";
  return `Dias abaixo do normal recuperados: ${total}.${extra}`;
}

/** A nova jornada para repor o que falta, ao lado da combinada. */
function CatchUpNote({ catchUp, hoursPerDay }: { catchUp: CatchUp; hoursPerDay: number }) {
  const { days, minutesPerDay } = catchUp;
  const where = days === 1 ? "no dia útil que resta" : `nos ${days} dias úteis que restam`;

  if (minutesPerDay > MAX_DAY_MINUTES) {
    return <p className="mt-1.5 text-[13px] text-muted">Não dá para recuperar tudo {where}.</p>;
  }

  return (
    <p className="mt-1.5 text-[13px] text-muted">
      Para recuperar, faça{" "}
      <strong className="money font-semibold whitespace-nowrap text-ink">{formatHours(minutesPerDay)} por dia</strong>{" "}
      {where} (o normal é {formatHours(Math.round(hoursPerDay * 60))}).
    </p>
  );
}

/** A legenda do calendário de ganhos e o balanço dos dias perdidos. */
export function CalendarLegend({ earnings, recovery, catchUp, hoursPerDay }: CalendarLegendProps) {
  const { openDays, pendingDays, days } = earnings;
  // A casa do feriado diz "folga", como qualquer dia parado; aqui fica dito por quê.
  const holidays = days.filter((day) => day.holiday && day.amount === null);

  return (
    <>
      <ul className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-muted">
        <li className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-lime-line bg-cell-fill" aria-hidden />
          Lançado (altura = valor do dia)
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-lime-line bg-cell-full" aria-hidden />
          Dia completo
        </li>
        {recovery.recovered > 0 && (
          <li className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-lime-line bg-cell-recovered" aria-hidden />
            Recuperado com extra
          </li>
        )}
        {pendingDays > 0 && (
          <li className="flex items-center gap-2">
            <span
              className="relative h-3.5 w-3.5 flex-none rounded-[5px] border border-dashed border-bad/70 bg-bad/10"
              aria-hidden
            >
              <span className="absolute top-0.5 right-0.5 h-1 w-1 rounded-full bg-bad" />
            </span>
            Já passou, sem lançamento
          </li>
        )}
        {openDays > pendingDays && (
          <li className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-dashed border-ink/40" aria-hidden />
            Previsto, dia útil a lançar
          </li>
        )}
      </ul>

      {holidays.length > 0 && (
        <p className="mt-2.5 text-[13px] text-muted">
          Feriado não é dia útil: {holidays.map((day) => `${dayMonthLabel(day.date)} (${day.holiday})`).join(", ")}.
        </p>
      )}
      {recovery.lost > 0 && <p className="mt-2.5 text-[13px] text-ink">{recoveryText(recovery)}</p>}
      {catchUp && <CatchUpNote catchUp={catchUp} hoursPerDay={hoursPerDay} />}
    </>
  );
}
