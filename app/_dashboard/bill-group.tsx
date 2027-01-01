import { cn, formatCurrencyBRL } from "@/lib/utils";
import { sortByAmount } from "@/services/expense.service";
import { isHouseShare } from "@/services/house-share.service";
import type { Occurrence } from "@/types/expense";

import { BillRow } from "./bill-row";
import { HouseShareRow } from "./house-share-row";
import { AMOUNT_COLUMN_CLASS } from "./row-actions";

interface BillGroupProps {
  title: string;
  dotClassName: string;
  total: number;
  occurrences: Occurrence[];
  /** De onde vem o valor da parte da casa, se ela estiver na lista. */
  houseNote?: string | null;
  /** A parte da casa pode ser marcada como paga daqui. */
  canPayHouse?: boolean;
  /** Uma soma além da do mês, ao pé da lista. Com ela o grupo aparece mesmo sem conta no mês. */
  footer?: { label: string; value: number } | null;
}

/** Um tipo de gasto com o subtotal e as contas do mês, da maior para a menor. As linhas seguem a largura da coluna. */
export function BillGroup(props: BillGroupProps) {
  const { title, dotClassName, total, occurrences, houseNote = null, canPayHouse = false, footer = null } = props;
  if (occurrences.length === 0 && !footer) return null;

  return (
    <div className="@container min-w-0">
      <div className="flex items-baseline justify-between gap-2.5 pb-2.5">
        <h3 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
          <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dotClassName)} />
          {title}
        </h3>
        <span className={cn("money text-[14px] font-semibold text-muted", AMOUNT_COLUMN_CLASS)}>
          {formatCurrencyBRL(total)}
        </span>
      </div>
      <ul>
        {sortByAmount(occurrences, "desc").map((occurrence) =>
          isHouseShare(occurrence.expense) ? (
            <HouseShareRow key={occurrence.expense.id} occurrence={occurrence} note={houseNote} canPay={canPayHouse} />
          ) : (
            <BillRow key={occurrence.expense.id} occurrence={occurrence} />
          )
        )}
      </ul>
      {footer && (
        <p className="flex items-baseline gap-3 border-t border-line pt-2.5">
          <span className="min-w-0 flex-1 text-[13px] text-muted">{footer.label}</span>
          <span className={cn("money text-[15px] font-bold text-ink", AMOUNT_COLUMN_CLASS)}>
            {formatCurrencyBRL(footer.value)}
          </span>
        </p>
      )}
    </div>
  );
}
