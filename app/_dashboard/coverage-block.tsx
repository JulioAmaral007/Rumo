import { MAX_DAY_MINUTES, formatHours } from "@/lib/hours";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { CatchUp, Coverage, CycleEarnings, CycleRecovery } from "@/types/income";

interface CoverageBlockProps {
  earnings: CycleEarnings;
  coverage: Coverage;
  recovery: CycleRecovery;
  catchUp: CatchUp | null;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
}

const days = (count: number) => `${count} ${count === 1 ? "dia" : "dias"}`;

/** A pergunta que o cartão do lançamento responde: quanto trabalho ainda falta para as contas. */
function headline({ missing, coveredOn, daysToCover }: Coverage, isClosed: boolean): [string, string] {
  if (missing === 0) {
    return ["O salário já cobriu as contas", coveredOn ? `Desde ${dayMonthLabel(coveredOn)}. O que entrar agora é sobra.` : ""];
  }
  const amount = formatCurrencyBRL(missing);
  if (isClosed) return [`Faltaram ${amount} para as contas`, "O ciclo já fechou."];
  if (daysToCover === null) {
    return ["Os dias que faltam não pagam todas as contas", `Faltam ${amount} além do que já foi lançado.`];
  }
  return [
    `${daysToCover === 1 ? "Falta" : "Faltam"} ${days(daysToCover)} de trabalho para pagar as contas`,
    `São ${amount} além do que já foi lançado.`,
  ];
}

/** Como fechar o plano e quanto o extra já repôs dos dias que ficaram abaixo do normal. */
function Recovery({ earnings, recovery, catchUp }: Pick<CoverageBlockProps, "earnings" | "recovery" | "catchUp">) {
  const { lost, recovered } = recovery;
  if (lost <= 0) return null;
  const isDone = round2(lost - recovered) <= 0;
  const amounts = `${formatCurrencyBRL(recovered)} dos ${formatCurrencyBRL(lost)}`;

  return (
    <p className="text-[14px] text-ink">
      {catchUp &&
        (catchUp.minutesPerDay > MAX_DAY_MINUTES ? (
          "Não dá mais para fechar o plano deste ciclo. "
        ) : (
          <>
            Para fechar o plano de {formatCurrencyBRL(earnings.plan)}, faça{" "}
            <strong className="money whitespace-nowrap">{formatHours(catchUp.minutesPerDay)} por dia</strong> até{" "}
            {dayMonthLabel(earnings.end)}.{" "}
          </>
        ))}
      {isDone
        ? `Os ${formatCurrencyBRL(lost)} que ficaram abaixo do normal já foram recuperados.`
        : `Você já recuperou ${amounts} que ficaram abaixo do normal.`}
    </p>
  );
}

/**
 * Embaixo do lançamento: os dias de trabalho que faltam para pagar as contas, um bloco por dia útil do ciclo (feitos,
 * os que ainda vão para as contas e os que viram sobra).
 */
export function CoverageBlock({ earnings, coverage, recovery, catchUp, today }: CoverageBlockProps) {
  const { loggedDays, openDays, daysToCover } = coverage;
  const [title, detail] = headline(coverage, earnings.end < today);
  const forBills = daysToCover ?? openDays;
  const forSurplus = openDays - forBills;

  return (
    <div className="mt-auto flex flex-col gap-3 border-t-[1.5px] border-line pt-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-[17px] leading-[1.15] font-bold tracking-[-0.03em] text-balance text-ink sm:text-[19px]">{title}</p>
        {detail && <p className="text-[14px] text-ink">{detail}</p>}
      </div>
      <div className="flex gap-[3px]" aria-hidden>
        {Array.from({ length: loggedDays + openDays }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-5 min-w-0 flex-1 rounded-[5px]",
              index < loggedDays ? "bg-ink" : index < loggedDays + forBills ? "bg-ink/30" : "border-[1.5px] border-ink/45"
            )}
          />
        ))}
      </div>
      <p className="-mt-1 text-[12.5px] text-ink">
        {days(loggedDays)} {loggedDays === 1 ? "feito" : "feitos"}
        {forBills > 0 && `${forSurplus > 0 ? "," : " e"} ${forBills} para as contas`}
        {forSurplus > 0 && ` e ${forSurplus} que ${forSurplus === 1 ? "vira" : "viram"} sobra`}.
      </p>
      <Recovery earnings={earnings} recovery={recovery} catchUp={catchUp} />
    </div>
  );
}
