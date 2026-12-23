import Link from "next/link";

import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { RESERVE_TARGET_MONTHS, SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";
import type { SurplusBucket, SurplusPlan } from "@/types/overview";

const HINTS: Record<SurplusBucket, React.ReactNode> = {
  reserve: "Tesouro Selic ou CDB com saque no dia",
  invest: (
    <>
      O que não vai fazer falta por anos. Veja os{" "}
      <Link href="/investments" className="underline underline-offset-2">
        limites da carteira
      </Link>
    </>
  ),
  buffer: "Folgas, meses fracos e gastos do ano",
  free: "Para gastar com o que quiser",
};

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** A fase da reserva: por que a divisão é essa. */
function stageNote({ stage, reserveGoal, monthsToGoal }: SurplusPlan): string {
  if (reserveGoal === null) return "Cadastre os gastos fixos para a sugestão se ajustar à sua reserva.";
  if (stage === "ready") return `A reserva de ${RESERVE_TARGET_MONTHS} meses está completa: dá para investir mais.`;
  const goal = `Foco em guardar ${reserveGoal.months} meses de fixos e parcelas`;
  if (reserveGoal.isReached || monthsToGoal === null) return `${goal}.`;
  return `${goal}: ${monthsToGoal === 1 ? "falta 1 mês" : `faltam ${monthsToGoal} meses`} neste ritmo.`;
}

/** Sem sobra não há o que dividir: o que fazer para atravessar o mês. */
function Shortfall({ plan }: { plan: SurplusPlan }) {
  const { surplus, hoursToCover, saved, isClosed } = plan;

  return (
    <ul className="flex list-disc flex-col gap-2 border-t border-line pt-3 pl-5 text-[13px] text-muted">
      {hoursToCover !== null && <li>Cerca de {hoursToCover}h a mais de trabalho cobrem a diferença.</li>}
      {!isClosed && <li>Adie o que for avulso e não abra parcela nova.</li>}
      {surplus < 0 && saved > 0 && (
        <li>
          Se precisar, use o guardado (<Money value={saved} />): é para isso que ele serve, e sai mais barato que o
          rotativo do cartão.
        </li>
      )}
      {surplus < 0 && <li>Evite o rotativo do cartão e o cheque especial, que estão entre os juros mais caros.</li>}
    </ul>
  );
}

/**
 * A terceira coluna de "Para onde vai o salário": o que já sobrou e uma sugestão de como dividir, que muda com a
 * reserva e com os meses seguintes.
 */
export function SurplusColumn({ plan }: { plan: SurplusPlan }) {
  const { surplus, isClosed, held, heldFor, divisible } = plan;
  const openLabel = surplus < 0 ? "Falta até agora" : "Sobra até agora";
  const closedLabel = surplus < 0 ? "Faltou" : "Sobrou";
  const shares = plan.shares.filter((share) => share.amount > 0);

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-2.5 pb-2.5">
        <h3 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
          <span aria-hidden className="h-2.5 w-2.5 flex-none rounded-[3px] bg-lime" />
          {isClosed ? closedLabel : openLabel}
        </h3>
        <span className={cn("money text-[14px] font-semibold", surplus < 0 ? "text-bad" : "text-muted")}>
          {formatCurrencyBRL(Math.abs(surplus))}
        </span>
      </div>

      {surplus <= 0 ? (
        <>
          {surplus === 0 && <p className="border-t border-line py-3 text-[13px] text-muted">Não sobra nada para dividir.</p>}
          <Shortfall plan={plan} />
        </>
      ) : (
        <>
          {held > 0 && heldFor !== null && (
            <p className="mb-2.5 rounded-[14px] bg-sunken px-4 py-3 text-[13px] text-muted">
              <strong className="text-ink">Antes de dividir:</strong> separe <Money value={held} /> para{" "}
              {monthName(heldFor)}, que não fecha só com o salário dele.
              {divisible > 0 && (
                <>
                  {" "}
                  Sobram <Money value={divisible} />.
                </>
              )}
            </p>
          )}
          <ul>
            {shares.map((share) => (
              <li key={share.bucket} className="flex justify-between gap-3.5 border-t border-line pt-[11px] pb-3">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-ink">{SURPLUS_BUCKET_LABELS[share.bucket]}</span>
                  <span className="block text-[13px] leading-[1.35] text-muted">{HINTS[share.bucket]}</span>
                </span>
                <span className="flex flex-none flex-col items-end">
                  <span className="money text-[15px] font-bold text-ink">{formatCurrencyBRL(share.amount)}</span>
                  <span className="text-[13px] text-muted">{share.percent}%</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line pt-3 text-[13px] text-muted">
            {stageNote(plan)}
            {!isClosed && " Conta só o que já foi lançado."}
          </p>
        </>
      )}
    </div>
  );
}
