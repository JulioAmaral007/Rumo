import { memo } from "react";

import { FREEDOM_YEAR_DAYS } from "@/services/financial-freedom.service";

const daysFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** "2,7 dias", ou "1 dia"; sem casa decimal quando já passa de 10. */
export function formatDays(days: number): string {
  const value = days >= 10 ? Math.round(days) : Math.round(days * 10) / 10;
  return `${daysFormat.format(value)} ${value <= 1 ? "dia" : "dias"}`;
}

/** Um quadradinho por dia do ano: os pagos pelo rendimento em verde, o dia parcial mais claro, o resto apagado. */
export const YearGrid = memo(function YearGrid({ days }: { days: number }) {
  const whole = Math.floor(days);
  return (
    <div
      role="img"
      aria-label={`Um ano em ${FREEDOM_YEAR_DAYS} quadradinhos; ${formatDays(days)} já são pagos pelo saque do patrimônio`}
      className="grid grid-flow-col grid-cols-[repeat(52,minmax(0,1fr))] grid-rows-7 gap-[2px] sm:gap-[3px]"
    >
      {Array.from({ length: FREEDOM_YEAR_DAYS }, (_, index) => (
        <div
          key={index}
          className={
            index < whole
              ? "aspect-square rounded-[2px] bg-slice-1"
              : index === whole && days > whole
                ? "aspect-square rounded-[2px] bg-slice-1/55"
                : "aspect-square rounded-[2px] bg-ink/10"
          }
        />
      ))}
    </div>
  );
});
