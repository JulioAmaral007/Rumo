import { cn, formatCurrencyBRL } from "@/lib/utils";

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

interface RulerProps {
  fixed: number;
  installments: number;
  singles: number;
  /** Renda usada na comparação; `null` quando não há. */
  income: number | null;
  /** O valor que ocupa a largura toda: a régua e a barra da renda dividem a mesma escala. */
  scale: number;
}

export function LegendItem({ dot, label, value, note }: { dot: string; label: string; value: string; note?: string }) {
  return (
    <li className="flex min-w-0 items-start gap-2.5">
      <span className={cn("mt-1 h-3 w-3 flex-none rounded-[4px]", dot)} aria-hidden />
      <span className="min-w-0">
        <span className="block text-[12.5px] text-muted">{label}</span>
        <span className="money block text-[15px] font-semibold text-ink sm:text-[16px]">{value}</span>
        {note && <span className="block text-[11.5px] text-faint">{note}</span>}
      </span>
    </li>
  );
}

export const legendClass = "mt-3 grid grid-cols-2 gap-x-4 gap-y-3 @lg:flex @lg:flex-wrap @lg:gap-x-8";

/**
 * A régua do mês: fixos, parcelas e avulsos ocupam seu pedaço da renda, e o que resta é a sobra. Se os
 * gastos passam da renda, a régua vira os gastos, um traço marca onde a renda acaba e o que passa dele fica
 * hachurado em âmbar.
 */
export function MonthRuler({ fixed, installments, singles, income, scale }: RulerProps) {
  const total = fixed + installments + singles;
  const result = income === null ? null : income - total;
  const surplus = Math.max(result ?? 0, 0);
  const domain = Math.max(income ?? 0, total);
  const width = scale > 0 ? (domain / scale) * 100 : 0;
  const incomeAt = income !== null && scale > 0 && income < total ? (income / scale) * 100 : null;
  const share = (value: number) => (income === null && total > 0 ? percent.format(value / total) : undefined);
  const segments = [
    { key: "fixed", amount: fixed, className: "bg-accent text-on-ink", text: "Fixos" },
    { key: "installments", amount: installments, className: "bg-parcel text-on-lime", text: "Parcelas" },
    { key: "singles", amount: singles, className: "bg-single text-on-ink", text: "Avulsos" },
  ]
    .filter((segment) => segment.amount > 0)
    .map((segment, index, list) => {
      const start = list.slice(0, index).reduce((sum, item) => sum + item.amount, 0);
      // A fração do pedaço antes do fim da renda: é onde o nome cabe sem cruzar o traço nem a hachura.
      const covered = income === null ? 1 : Math.min(1, Math.max(0, (income - start) / segment.amount));
      return { ...segment, covered };
    });

  return (
    <div className="@container">
      <p className="eyebrow mb-3">
        A régua do mês · {income === null ? "no que vão os gastos" : "pra onde vai o salário"}
      </p>

      {domain > 0 && (
        <div className="relative" aria-hidden>
          <div
            className="flex h-14 gap-[3px] overflow-hidden rounded-[14px] transition-[width] duration-700 ease-out sm:h-[72px]"
            style={{ width: `${width}%` }}
          >
            {segments.map((segment) => (
              <span
                key={segment.key}
                className={cn("flex min-w-1 basis-0 rounded-[4px]", segment.className)}
                style={{ flexGrow: segment.amount }}
              >
                {/* O nome só aparece quando cabe inteiro. */}
                <span className="@container flex items-center" style={{ width: `${segment.covered * 100}%` }}>
                  <span className="hidden whitespace-nowrap px-4 text-[14px] font-semibold @[6rem]:block">
                    {segment.text}
                  </span>
                </span>
              </span>
            ))}
            {surplus > 0 && (
              <span
                className="@container flex min-w-1 basis-0 items-center rounded-[4px] rounded-r-[14px] bg-lime"
                style={{ flexGrow: surplus }}
              >
                <span className="hidden whitespace-nowrap px-4 text-[14px] font-semibold text-on-lime @[13rem]:block">
                  Sobra {formatCurrencyBRL(surplus)}
                </span>
              </span>
            )}
          </div>
          {incomeAt !== null && (
            <span
              className="hatch-over absolute inset-y-0 rounded-r-[14px] border-2 border-bad transition-[left,width] duration-700 ease-out"
              style={{ left: `${incomeAt}%`, width: `${width - incomeAt}%` }}
            />
          )}
          {incomeAt !== null && (
            <span
              className="absolute -inset-y-1.5 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface"
              style={{ left: `${incomeAt}%` }}
            />
          )}
        </div>
      )}

      <ul className={legendClass}>
        <LegendItem dot="bg-accent" label="Fixos" value={formatCurrencyBRL(fixed)} note={share(fixed)} />
        <LegendItem
          dot="bg-parcel"
          label="Parcelas"
          value={formatCurrencyBRL(installments)}
          note={share(installments)}
        />
        {singles > 0 && (
          <LegendItem dot="bg-single" label="Avulsos" value={formatCurrencyBRL(singles)} note={share(singles)} />
        )}
        {result !== null && (
          <LegendItem
            dot={result >= 0 ? "border border-lime-line bg-lime" : "hatch-over border border-bad"}
            label={result >= 0 ? "Sobra" : "Falta"}
            value={formatCurrencyBRL(Math.abs(result))}
            note={incomeAt !== null ? "hachurado: depois do fim da renda" : undefined}
          />
        )}
      </ul>
    </div>
  );
}

interface IncomeTrackProps {
  /** O salário comparado com os gastos: lançado mais previsto. */
  income: number;
  earned: number;
  /** O previsto se todos os dias úteis tivessem exatamente a jornada. */
  plan: number;
  workedDays: number;
  /** Dias úteis do ciclo ainda sem lançamento. */
  openDays: number;
  workDays: number;
  dailyPlan: number;
  scale: number;
}

/** De onde vem o salário, na mesma escala da régua: o que já foi ganho, o que falta lançar e o plano. */
export function IncomeTrack(props: IncomeTrackProps) {
  const { income, earned, plan, workedDays, openDays, workDays, dailyPlan, scale } = props;
  const toPercent = (value: number) => (scale > 0 ? (value / scale) * 100 : 0);
  const pending = Math.max(income - earned, 0);
  const hatch = "repeating-linear-gradient(135deg, var(--planned) 0 4px, transparent 4px 8px)";

  return (
    <div className="@container">
      <p className="eyebrow">De onde vem · na mesma escala</p>

      <div className="relative mt-2.5 h-7" aria-hidden>
        <span
          className="absolute top-2 left-0 h-3 rounded-full bg-ink transition-[width] duration-700"
          style={{ width: `${toPercent(earned)}%` }}
        />
        {pending > 0 && (
          <span
            className="absolute top-2 h-3 rounded-full border border-dashed border-ink/35"
            style={{ left: `${toPercent(earned)}%`, width: `${toPercent(pending)}%`, backgroundImage: hatch }}
          />
        )}
        {plan > 0 && (
          <span
            className="absolute inset-y-0 -translate-x-full border-l-2 border-dashed border-faint"
            style={{ left: `${toPercent(plan)}%` }}
          />
        )}
      </div>

      <ul className={legendClass}>
        <LegendItem
          dot="bg-ink"
          label="Já ganho"
          value={formatCurrencyBRL(earned)}
          note={`${workedDays} ${workedDays === 1 ? "dia trabalhado" : "dias trabalhados"}`}
        />
        <LegendItem
          dot="border border-dashed border-faint bg-planned"
          label="Previsto a lançar"
          value={formatCurrencyBRL(pending)}
          note={`${openDays} ${openDays === 1 ? "dia útil" : "dias úteis"} sem lançamento`}
        />
        <LegendItem
          dot="border-l-2 border-dashed border-faint !w-0.5 !h-4 !rounded-none mx-[5px]"
          label="Plano"
          value={formatCurrencyBRL(plan)}
          note={`${workDays} dias úteis × ${formatCurrencyBRL(dailyPlan)}`}
        />
        <LegendItem
          dot="border border-ink"
          label={income === earned ? "Salário lançado" : "Salário previsto"}
          value={formatCurrencyBRL(income)}
          note={income === earned ? "tudo já lançado" : "ganho + previsto"}
        />
      </ul>
    </div>
  );
}
