const RADIUS = 51;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 2.5;

interface RingProps {
  fixed: number;
  installments: number;
  singles: number;
  /** Renda usada na comparação; `null` quando não há. */
  income: number | null;
  /** Texto do centro, de cima para baixo. */
  caption: string;
  value: string;
  detail: string;
  valueClassName: string;
}

/**
 * O mês num anel: fixos, parcelas e avulsos ocupam sua fatia da renda e o trilho vazio é a sobra. Se os gastos
 * passam da renda, o anel vira os gastos e um traço marca onde a renda acaba.
 */
export function MonthRing(props: RingProps) {
  const { fixed, installments, singles, income, caption, value, detail, valueClassName } = props;
  const total = fixed + installments + singles;
  const domain = Math.max(income ?? 0, total);
  const slices = [
    { key: "fixed", amount: fixed, color: "var(--accent)" },
    { key: "installments", amount: installments, color: "var(--parcel)" },
    { key: "singles", amount: singles, color: "var(--single)" },
  ].filter((slice) => slice.amount > 0);
  const isWholeRing = slices.length === 1 && slices[0].amount === domain;
  const incomeAt = income !== null && domain > 0 && income < total ? income / domain : null;

  return (
    // Em telas de 360px o anel encolhe para os rótulos da legenda ao lado caberem.
    <div className="relative h-28 w-28 flex-none min-[380px]:h-36 min-[380px]:w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--ink)" strokeOpacity="0.09" strokeWidth="13" />
        {slices.map((slice, index) => {
          const before = slices.slice(0, index).reduce((sum, item) => sum + item.amount, 0);
          const length = (slice.amount / domain) * CIRCUMFERENCE;
          const visible = Math.max(length - (isWholeRing ? 0 : GAP), 0.5);
          return (
            <circle
              key={slice.key}
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke={slice.color}
              strokeWidth="13"
              strokeDasharray={`${visible} ${CIRCUMFERENCE - visible}`}
              strokeDashoffset={-(before / domain) * CIRCUMFERENCE}
              className="transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-out"
            />
          );
        })}
        {incomeAt !== null && (
          <g transform={`rotate(${incomeAt * 360} 60 60)`}>
            <line x1="101" y1="60" x2="119" y2="60" stroke="var(--surface)" strokeWidth="6" />
            <line x1="101" y1="60" x2="119" y2="60" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center min-[380px]:px-4">
        <span className="text-[11px] leading-tight text-muted">{caption}</span>
        <span className={`money text-[16px] font-bold leading-tight [font-variant-numeric:proportional-nums] min-[380px]:text-[20px] ${valueClassName}`}>
          {value}
        </span>
        <span className="text-[10.5px] leading-tight text-muted">{detail}</span>
      </div>
    </div>
  );
}
