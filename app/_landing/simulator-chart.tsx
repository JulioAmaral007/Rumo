interface SimulatorChartProps {
  cumulative: number[];
  bills: number;
  coverDay: number | null;
}

const WIDTH = 440;
const HEIGHT = 140;
const TOP_GAP = 10;

/**
 * O salário acumulado, dia trabalhado a dia trabalhado, contra a linha das contas: a mesma leitura do card "Salário do
 * ciclo". Só leitura, sem arrastar: os números estão escritos ao lado.
 */
export function SimulatorChart({ cumulative, bills, coverDay }: SimulatorChartProps) {
  const total = cumulative.at(-1) ?? 0;
  const max = Math.max(total, bills, 1);
  const count = cumulative.length;
  const x = (index: number) => (count <= 1 ? WIDTH : (index / count) * WIDTH);
  const y = (value: number) => HEIGHT - (value / max) * (HEIGHT - TOP_GAP);
  const points = [`0,${HEIGHT}`, ...cumulative.map((value, index) => `${x(index + 1)},${y(value)}`)];
  const billsY = y(bills);
  const coverX = coverDay ? x(coverDay) : null;

  return (
    <div className="rounded-[18px] bg-sunken px-4 pb-3 pt-4">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width="100%"
        height="140"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Salário acumulado no mês, até ${count} dias trabalhados, contra a linha das contas`}
      >
        <polygon points={`${points.join(" ")} ${WIDTH},${HEIGHT}`} fill="color-mix(in srgb, var(--surplus) 16%, transparent)" />
        <polyline points={points.join(" ")} fill="none" stroke="var(--surplus)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {bills > 0 && (
          <line x1="0" y1={billsY} x2={WIDTH} y2={billsY} stroke="var(--bad)" strokeWidth="1.6" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        )}
        {coverX !== null && (
          <line x1={coverX} y1={TOP_GAP / 2} x2={coverX} y2={HEIGHT} stroke="var(--ink)" strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-surplus" />Salário acumulado</span>
        {bills > 0 && <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-bad" />Contas do mês</span>}
        {coverX !== null && <span className="flex items-center gap-1.5"><span className="h-3 w-px bg-ink" />Dia em que cobre</span>}
      </div>
    </div>
  );
}
