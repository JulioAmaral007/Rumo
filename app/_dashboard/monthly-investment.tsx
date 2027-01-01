import { ChevronDown } from "lucide-react";

import { dayMonthLabel, monthName } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { InvestmentPick, MonthlyInvestment } from "@/types/overview";
import type { MonthKey } from "@/types/month";

import { CLASS_ICONS } from "../investments/asset-icons";

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** Quanto comprar: as unidades, no que se compra por unidade, ou a taxa do título. */
function describePick({ assetClass, name, quantity, price }: InvestmentPick): string {
  if (quantity === null || price === null) return name;
  const unit = assetClass === "stock" ? ["ação", "ações"] : ["cota", "cotas"];
  return `${quantity} ${quantity === 1 ? unit[0] : unit[1]} a ${formatCurrencyBRL(price)}`;
}

/** Um papel e o valor dele; um toque abre o porquê e o risco. */
function PickRow({ pick }: { pick: InvestmentPick }) {
  const Icon = CLASS_ICONS[pick.assetClass];

  return (
    <li className="border-t border-line">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-1.5 [&::-webkit-details-marker]:hidden">
          <Icon className="h-[18px] w-[18px] flex-none text-muted" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-medium break-words text-ink">{pick.label}</span>
            <span className="text-[13px] text-muted">{describePick(pick)}</span>
          </span>
          <span className="money flex-none text-[15px] font-semibold text-ink">{formatCurrencyBRL(pick.amount)}</span>
          <ChevronDown className="h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="flex flex-col gap-1.5 pb-3 text-[13px] text-muted">
          <p>
            <strong className="text-ink">Por quê:</strong> {pick.reason}
            {pick.margin !== null && ` Está ${percent.format(pick.margin)} abaixo do menor preço teto.`}
          </p>
          <p>
            <strong className="text-ink">Risco:</strong> {pick.risks}
          </p>
        </div>
      </details>
    </li>
  );
}

interface MonthlyInvestmentListProps {
  month: MonthKey;
  investment: MonthlyInvestment;
  /** O ciclo já fechou: o valor é o que de fato sobrou, e não a previsão. */
  isClosed: boolean;
}

/** No que investir a fatia do mês, embaixo da divisão da sobra. */
export function MonthlyInvestmentList({ month, investment, isClosed }: MonthlyInvestmentListProps) {
  const { amount, picks, leftover, researchedAt, isCurrent } = investment;

  return (
    <div className="min-w-0 border-t border-line pt-2.5">
      <h4 className="flex items-baseline justify-between gap-2.5 pb-2 text-[15px] font-bold text-ink">
        Onde investir em {monthName(month)}
        <span className="money flex-none">{formatCurrencyBRL(amount)}</span>
      </h4>
      {!isClosed && (
        <p className="pb-2 text-[13px] text-muted">Pela sobra prevista: espere o ciclo fechar para comprar.</p>
      )}
      <ul>
        {picks.map((pick) => (
          <PickRow key={pick.label} pick={pick} />
        ))}
      </ul>
      <p className="border-t border-line pt-2.5 text-[13px] text-muted">
        {leftover > 0 && `Ficam ${formatCurrencyBRL(leftover)} para o mês que vem. `}
        Preços da pesquisa de {dayMonthLabel(researchedAt)}
        {isCurrent ? "" : ` (a de ${monthName(month)} ainda não foi importada)`}: confira antes de comprar. É uma sugestão para
        estudar, não uma recomendação.
      </p>
    </div>
  );
}
