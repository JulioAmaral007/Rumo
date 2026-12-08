import { cn, formatCurrencyBRL } from "@/lib/utils";

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

interface RulerProps {
  fixed: number;
  installments: number;
  singles: number;
  /** Renda usada na comparação; `null` quando não há. */
  income: number | null;
  /** O valor que ocupa a largura toda: a régua usa a escala do maior entre gastos e salário. */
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
 * hachurado em âmbar. Os nomes e valores ficam na legenda: a barra é fina e não carrega texto.
 */
export function MonthRuler({ fixed, installments, singles, income, scale }: RulerProps) {
  const total = fixed + installments + singles;
  const result = income === null ? null : income - total;
  const surplus = Math.max(result ?? 0, 0);
  const domain = Math.max(income ?? 0, total);
  const width = scale > 0 ? (domain / scale) * 100 : 0;
  const incomeAt = income !== null && scale > 0 && income < total ? (income / scale) * 100 : null;
  // A parte de cada um: do salário e, sem salário, do total dos gastos.
  const base = income ?? total;
  const share = (value: number) => (base > 0 ? percent.format(value / base) : undefined);
  const segments = [
    { key: "fixed", amount: fixed, className: "bg-accent" },
    { key: "installments", amount: installments, className: "bg-parcel" },
    { key: "singles", amount: singles, className: "bg-single" },
  ].filter((segment) => segment.amount > 0);

  return (
    <div className="@container">
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-[15px] font-semibold text-ink">
          {income === null ? "No que vão os gastos" : "Para onde vai o salário"}
        </h3>
        {income !== null && <p className="text-[13px] text-muted">sobre {formatCurrencyBRL(income)} do salário</p>}
      </div>

      {domain > 0 && (
        <div className="relative" aria-hidden>
          <div
            className="flex h-4 gap-[3px] overflow-hidden rounded-full motion-size"
            style={{ width: `${width}%` }}
          >
            {segments.map((segment) => (
              <span
                key={segment.key}
                className={cn("min-w-1.5 basis-0 rounded-[4px] motion-size", segment.className)}
                style={{ flexGrow: segment.amount }}
              />
            ))}
            {surplus > 0 && (
              <span className="min-w-1.5 basis-0 rounded-[4px] bg-lime motion-size" style={{ flexGrow: surplus }} />
            )}
          </div>
          {incomeAt !== null && (
            <span
              className="hatch-over absolute inset-y-0 rounded-r-full border-2 border-bad motion-size"
              style={{ left: `${incomeAt}%`, width: `${width - incomeAt}%` }}
            />
          )}
          {incomeAt !== null && (
            <span
              className="absolute -inset-y-1.5 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface motion-size"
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
            note={incomeAt !== null ? "hachurado: depois do fim da renda" : share(result)}
          />
        )}
      </ul>
    </div>
  );
}
