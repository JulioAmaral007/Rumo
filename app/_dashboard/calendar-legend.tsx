import { formatCurrencyBRL, round2 } from "@/lib/utils";
import type { CycleEarnings, CycleRecovery } from "@/types/income";

interface CalendarLegendProps {
  earnings: CycleEarnings;
  recovery: CycleRecovery;
}

/** Diz em números se o excedente está dando conta dos dias que ficaram abaixo. */
function recoveryText({ lost, recovered, surplus }: CycleRecovery): string {
  const missing = round2(lost - recovered);
  const total = `${formatCurrencyBRL(recovered)} de ${formatCurrencyBRL(lost)}`;
  if (missing > 0) return `Recuperado ${total} dos dias abaixo do normal. Faltam ${formatCurrencyBRL(missing)}.`;
  const extra = surplus > 0 ? ` Ainda sobram ${formatCurrencyBRL(surplus)} de extra.` : "";
  return `Dias abaixo do normal recuperados: ${total}.${extra}`;
}

/** A legenda do calendário de ganhos e o balanço dos dias perdidos. */
export function CalendarLegend({ earnings, recovery }: CalendarLegendProps) {
  const { openDays, pendingDays } = earnings;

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

      {recovery.lost > 0 && <p className="mt-2.5 text-[13px] text-ink">{recoveryText(recovery)}</p>}
    </>
  );
}
