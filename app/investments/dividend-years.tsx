import { useState } from "react";

import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { DividendYear } from "@/types/portfolio-analysis";

import { FoldButton, FoldPanel } from "./fold";

/** "2026 já pagou R$ 41,20 a mais que 2025 inteiro", ou quanto falta para alcançar. */
function describeTrend(years: DividendYear[]): string {
  const current = years[years.length - 1];
  const previous = years[years.length - 2];
  const difference = round2(current.amount - previous.amount);
  if (difference > 0) return `${current.year} já pagou ${formatCurrencyBRL(difference)} a mais que ${previous.year} inteiro.`;
  if (difference < 0) return `Faltam ${formatCurrencyBRL(-difference)} para ${current.year} alcançar ${previous.year}.`;
  return `${current.year} já pagou o mesmo que ${previous.year} inteiro.`;
}

/**
 * Os proventos recebidos em cada ano, uma linha por ano, dentro do card escuro. Só aparece com dois anos ou mais.
 * Começa recolhida (abrir vale só na tela, não é guardado) e, assim, ainda diz como o ano vai.
 */
export function DividendYears({ years }: { years: DividendYear[] }) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  if (years.length < 2) return null;
  const max = Math.max(...years.map(({ amount }) => amount));
  const last = years.length - 1;

  return (
    <section className="deep-scope flex flex-col border-t border-deep-line pt-4">
      <div className="flex min-h-8 items-center gap-2">
        <h3 className="text-[15px] leading-snug font-bold">Proventos por ano</h3>
        <FoldButton
          isCollapsed={isCollapsed}
          subject="Proventos por ano"
          count={years.length}
          unit={["ano", "anos"]}
          onToggle={() => setIsCollapsed((current) => !current)}
        />
      </div>
      <FoldPanel isCollapsed={isCollapsed}>
        <ul className="flex flex-col gap-1.5 py-1.5">
          {years.map(({ year, amount }, index) => (
            <li key={year} className="flex min-h-6 items-center gap-3">
              <span className={cn("money w-9 flex-none text-[13px]", index === last ? "font-bold" : "text-on-deep-muted")}>{year}</span>
              <span aria-hidden className="h-2.5 min-w-0 flex-1 rounded-full bg-deep-empty">
                {amount > 0 && (
                  <span
                    className={cn("motion-size block h-full min-w-1.5 rounded-full bg-deep-fill", index < last && "opacity-55")}
                    style={{ width: `${(amount / max) * 100}%` }}
                  />
                )}
              </span>
              <span className="money min-w-[4.75rem] flex-none text-right text-[14px] font-bold">{formatCurrencyBRL(amount)}</span>
            </li>
          ))}
        </ul>
      </FoldPanel>
      <p className="money mt-1 text-[13px] text-on-deep-muted">{describeTrend(years)}</p>
    </section>
  );
}
