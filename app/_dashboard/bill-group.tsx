import { cn, formatCurrencyBRL } from "@/lib/utils";
import { sortByAmount } from "@/services/expense.service";
import { isHouseShare } from "@/services/house-share.service";
import type { Occurrence } from "@/types/expense";

import { BillRow } from "./bill-row";
import { HouseShareRow } from "./house-share-row";

interface BillGroupProps {
  title: string;
  dotClassName: string;
  total: number;
  occurrences: Occurrence[];
  /** De onde vem o valor da parte da casa, se ela estiver na lista. */
  houseNote?: string | null;
}

/** Um tipo de gasto com o subtotal e as contas do mês, da maior para a menor. As linhas seguem a largura da coluna. */
export function BillGroup({ title, dotClassName, total, occurrences, houseNote = null }: BillGroupProps) {
  if (occurrences.length === 0) return null;

  return (
    <div className="@container min-w-0">
      <div className="flex items-baseline justify-between gap-2.5 pb-2.5">
        <h3 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
          <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dotClassName)} />
          {title}
        </h3>
        {/* O recuo alinha o subtotal com os valores, que têm os botões de editar e remover à direita (`row-actions.tsx`). */}
        <span className="money text-[14px] font-semibold text-muted [@media(hover:hover)]:@md:mr-19">
          {formatCurrencyBRL(total)}
        </span>
      </div>
      <ul>
        {sortByAmount(occurrences, "desc").map((occurrence) =>
          isHouseShare(occurrence.expense) ? (
            <HouseShareRow key={occurrence.expense.id} occurrence={occurrence} note={houseNote} />
          ) : (
            <BillRow key={occurrence.expense.id} occurrence={occurrence} />
          )
        )}
      </ul>
    </div>
  );
}
