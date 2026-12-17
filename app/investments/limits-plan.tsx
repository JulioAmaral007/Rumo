import { monthName } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { ContributionPlan } from "@/services/contribution-plan.service";
import type { MonthKey } from "@/types/month";

const DESTINATION_TEXT = {
  international: "em internacionais",
  free: "na reserva, no Tesouro ou em internacionais",
} as const;

/** "Próximo aporte": o que o mês separa para investir, e quanto isso anda nos limites, sem vender nada. */
export function NextContribution({ plan, month }: { plan: ContributionPlan; month: MonthKey }) {
  const { amount, needed, budget, resolved, months, destination, fixes, alerts, reserve } = plan;
  const fromSurplus = budget !== null && budget > 0;
  return (
    <section
      aria-label="Próximo aporte"
      className="flex flex-col gap-3 rounded-[18px] border border-lime-line bg-lime-soft p-5 sm:p-[22px]"
    >
      <span className="eyebrow text-good">Próximo aporte</span>
      <div className="flex flex-col gap-1.5">
        <p className="display text-[clamp(26px,3vw,34px)] leading-[1.1] tracking-[-0.03em] text-ink">
          {formatCurrencyBRL(amount)}{" "}
          <span className="text-[0.62em] font-medium tracking-normal text-muted">{DESTINATION_TEXT[destination]}</span>
        </p>
        <p className="text-[15px] leading-snug text-muted">
          {fromSurplus && <>É o que a sobra de {monthName(month)} separa para investir. </>}
          {budget === 0 && <>A sobra de {monthName(month)} não separa nada para investir: este é o valor que os limites pedem. </>}
          {resolved > 0 && (
            <>
              Resolve{" "}
              <strong className="font-semibold text-ink">
                {resolved === alerts ? (resolved === 1 ? "o alerta" : `os ${resolved} alertas`) : `${resolved} dos ${alerts} alertas`}
              </strong>{" "}
              sem vender nada.
            </>
          )}
          {months !== null && (
            <>
              {" "}
              {fixes.length === 1 ? "O limite pede" : "Todos os limites pedem"}{" "}
              <span className="money">{formatCurrencyBRL(needed)}</span>: cerca de {months} meses nesse ritmo, sem vender
              nada.
            </>
          )}
          {reserve && (
            <>
              {" "}
              <strong className="font-semibold text-ink">A reserva fica à parte:</strong> faltam{" "}
              <span className="money">{formatCurrencyBRL(reserve.missing)}</span> para {reserve.floorMonths} meses.
            </>
          )}
        </p>
      </div>
    </section>
  );
}
