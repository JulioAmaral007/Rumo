import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import { RESERVE_TARGET_MONTHS, SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";
import type { MonthlyInvestment, SurplusBucket, SurplusPlan, SurplusShare } from "@/types/overview";

import { MonthlyInvestmentList } from "./monthly-investment";

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** A fase da reserva: por que a divisão é essa. */
export function describeStage({ stage, reserveGoal }: SurplusPlan): string {
  if (reserveGoal === null) return "Cadastre os gastos fixos para a sugestão se ajustar à sua reserva.";
  if (stage === "ready") return `A reserva de ${RESERVE_TARGET_MONTHS} meses está completa: dá para investir mais.`;
  return `Até a reserva chegar a ${RESERVE_TARGET_MONTHS} meses de fixos e parcelas, só uma parte da sobra vai para investir; depois, mais.`;
}

/** Por que não há divisão, quando os números de cima não dizem sozinhos. */
function describeNoSplit({ surplus, singles, missing }: SurplusPlan): string | null {
  if (surplus < 0) return null;
  if (singles === 0) return "Não sobra nada para dividir.";
  return missing === 0 ? "Os avulsos usam toda a sobra." : "Os avulsos passaram da sobra.";
}

/** Sem sobra não há o que dividir: o que fazer para atravessar o mês. */
function Shortfall({ plan }: { plan: SurplusPlan }) {
  const { missing, hoursToCover, saved, isClosed } = plan;

  return (
    <ul className="flex list-disc flex-col gap-1.5 border-t border-line pt-2.5 pl-5 text-[13px] text-muted">
      {hoursToCover !== null && <li>Cerca de {hoursToCover}h a mais de trabalho cobrem a diferença.</li>}
      {!isClosed && <li>Adie o que for avulso e não abra parcela nova.</li>}
      {missing > 0 && saved > 0 && (
        <li>
          Se precisar, use o guardado (<Money value={saved} />): é para isso que ele serve, e sai mais barato que o
          rotativo do cartão.
        </li>
      )}
      {missing > 0 && <li>Evite o rotativo do cartão e o cheque especial, que estão entre os juros mais caros.</li>}
    </ul>
  );
}

/** Do mais comprometido ao mais livre: o Livre, que paga os avulsos, fica por último. */
const SHARE_ORDER: SurplusBucket[] = ["invest", "buffer", "free"];

/** Uma fatia da sobra: o que resta nela e, em azul, o que os avulsos já usaram. */
function ShareRow({ share, divisible }: { share: SurplusShare; divisible: number }) {
  const { amount, usedBySingles } = share;
  const widthOf = (value: number) => `${(value / divisible) * 100}%`;

  return (
    <li className="flex flex-col gap-1.5 pt-2 pb-1.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 text-[15px] font-medium text-ink">{SURPLUS_BUCKET_LABELS[share.bucket]}</span>
        <span className="flex flex-none items-baseline gap-1.5">
          <span className="text-[13px] text-muted">{share.percent}%</span>
          <span className="money text-[15px] font-semibold text-ink">{formatCurrencyBRL(amount)}</span>
        </span>
      </span>
      <span aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-track">
        {amount > 0 && <span className="motion-size rounded-full bg-lime" style={{ width: widthOf(amount) }} />}
        {usedBySingles > 0 && (
          <span className="motion-size rounded-full bg-single" style={{ width: widthOf(usedBySingles) }} />
        )}
      </span>
      {usedBySingles > 0 && (
        <span className="text-[13px] leading-[1.35] text-muted">
          <Money value={round2(amount + usedBySingles)} /> menos <Money value={usedBySingles} /> de avulsos
        </span>
      )}
    </li>
  );
}

/** O número da sobra na linha do título, como nas outras colunas, a conta que chega nele e o líquido. */
function SurplusSummary({ plan, bills }: { plan: SurplusPlan; bills: number }) {
  const { surplus, isClosed, singles } = plan;
  const isShort = surplus < 0;
  const net = round2(surplus - singles);
  const openLabel = isShort ? "Falta até agora" : "Sobra até agora";
  const closedLabel = isShort ? "Faltou" : "Sobrou";

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2.5 pb-2.5">
        <h3 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
          <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", isShort ? "bg-bad" : "bg-lime")} />
          {isClosed ? closedLabel : openLabel}
        </h3>
        {/* Maior que os subtotais, mas sem esticar a linha: os títulos das três colunas ficam na mesma altura. */}
        <span className={cn("money text-[22px] leading-5 font-bold tracking-[-0.03em]", isShort ? "text-bad" : "text-ink")}>
          {formatCurrencyBRL(Math.abs(surplus))}
        </span>
      </div>
      <div className="flex flex-col gap-1 border-t border-line py-2.5">
        <p className="text-[13px] text-muted">
          <Money value={round2(surplus + bills)} /> {isClosed ? "ganhos" : "já ganhos"} menos <Money value={bills} /> de contas
        </p>
        {/* Sem avulsos o líquido seria o mesmo número de cima. */}
        {singles > 0 && (
          <p className="flex items-baseline justify-between gap-2.5">
            <span className="min-w-0 text-[15px] font-semibold text-ink">
              {net < 0 ? "Faltou líquido" : "Sobrou líquido"}{" "}
              <span className="text-[13px] font-normal text-muted">após os avulsos</span>
            </span>
            <span className={cn("money flex-none text-[17px] font-bold", net < 0 ? "text-bad" : "text-good")}>
              {formatCurrencyBRL(Math.abs(net))}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/** O que sai da sobra antes da divisão, para um mês seguinte que não fecha. */
function HeldNote({ plan }: { plan: SurplusPlan }) {
  const { held, heldFor, divisible, shares, singles } = plan;
  if (held <= 0 || heldFor === null) return null;

  return (
    <p className="my-1.5 rounded-[14px] bg-sunken px-3.5 py-2.5 text-[13px] text-muted">
      <strong className="text-ink">Antes de dividir:</strong> separe <Money value={held} /> para {monthName(heldFor)}, que não
      fecha só com o salário dele.
      {shares.length === 0 && singles > 0 && " O resto paga os avulsos."}
      {shares.length > 0 && (
        <>
          {" "}
          Sobram <Money value={divisible} />.
        </>
      )}
    </p>
  );
}

/** A divisão sugerida ou, quando não há o que dividir, o que fazer. */
function SurplusSplit({ plan }: { plan: SurplusPlan }) {
  const { surplus, divisible, singles } = plan;

  // Dividir só faz sentido com o que resta depois dos avulsos.
  if (surplus <= singles) {
    const reason = describeNoSplit(plan);
    return (
      <div className="min-w-0">
        {reason && <p className="border-t border-line py-2.5 text-[13px] text-muted">{reason}</p>}
        <Shortfall plan={plan} />
      </div>
    );
  }

  // Uma fatia que os avulsos zeraram continua à vista: é ela que explica para onde o dinheiro foi.
  const shares = SHARE_ORDER.flatMap((bucket) =>
    plan.shares.filter((share) => share.bucket === bucket && (share.amount > 0 || share.usedBySingles > 0))
  );

  return (
    <div className="min-w-0 border-t border-line pt-2.5">
      <h4 className="text-[13px] text-muted">Como dividir</h4>
      <HeldNote plan={plan} />
      <ul>
        {shares.map((share) => (
          <ShareRow key={share.bucket} share={share} divisible={divisible} />
        ))}
      </ul>
    </div>
  );
}

/** Quem paga os avulsos: só o Livre ou, quando ele não basta, também outras fatias. */
export function getSinglesTitle(plan: SurplusPlan | null): string {
  if (plan === null || plan.shares.length === 0) return "Avulsos, só neste mês";
  const isFreeEnough = plan.shares.every((share) => share.bucket === "free" || share.usedBySingles === 0);
  return isFreeEnough ? "Avulsos, pagos pelo Livre" : "Avulsos, pagos pela sobra";
}

interface SurplusColumnProps {
  plan: SurplusPlan;
  /** No que investir a fatia do mês; `null` sem valor ou sem pesquisa. */
  investment: MonthlyInvestment | null;
  /** As contas do mês: fixos e parcelas. */
  bills: number;
}

/**
 * A coluna da sobra em "Para onde vai o salário": quanto já sobrou das contas e como dividir. Quando ocupa a linha
 * inteira (meia largura), a divisão fica ao lado do número.
 */
export function SurplusColumn({ plan, investment, bills }: SurplusColumnProps) {
  return (
    <div className="@container min-w-0">
      <div className="grid items-start gap-x-10 @2xl:grid-cols-2">
        <SurplusSummary plan={plan} bills={bills} />
        <SurplusSplit plan={plan} />
      </div>
      {investment && <MonthlyInvestmentList month={plan.month} investment={investment} isClosed={plan.isClosed} />}
    </div>
  );
}
