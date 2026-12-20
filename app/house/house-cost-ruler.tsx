import { cn, formatCurrencyBRL } from "@/lib/utils";

interface CostPart {
  key: string;
  label: string;
  /** O que mais se diz da parte ("7 contas", "23 compras"). */
  detail: string | null;
  value: number;
  color: string;
}

interface HouseCostRulerProps {
  /** As contas do mês (sem o cartão e as caixinhas, que entram sozinhos). */
  bills: number;
  billCount: number;
  invoice: number;
  purchaseCount: number;
  className?: string;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * "Contas e cartão da casa": uma barra fina com as contas e o cartão da casa, e a legenda com o valor e a parte de cada
 * um. As caixinhas ficam fora (pedido do dono, 2026-12-20): têm o card delas. As cores são as do "Quanto a casa custou";
 * o valor escrito vai sempre ao lado.
 */
export function HouseCostRuler({ bills, billCount, invoice, purchaseCount, className }: HouseCostRulerProps) {
  const parts: CostPart[] = [
    { key: "bills", label: "Contas", detail: billCount > 0 ? plural(billCount, "conta", "contas") : null, value: bills, color: "bg-accent" },
    {
      key: "invoice",
      label: "Cartão da casa",
      detail: purchaseCount > 0 ? plural(purchaseCount, "compra", "compras") : null,
      value: invoice,
      color: "bg-parcel/70",
    },
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total <= 0) return null;
  const shown = parts.filter((part) => part.value > 0);

  return (
    <section aria-labelledby="house-cost-parts" className={cn("flex flex-col gap-3", className)}>
      <h3 id="house-cost-parts" className="eyebrow">
        Contas e cartão da casa
      </h3>
      <div aria-hidden className="flex h-4 gap-0.5">
        {shown.map((part) => (
          <span
            key={part.key}
            className={cn("motion-size h-full min-w-1 rounded-[5px]", part.color)}
            style={{ width: `${(part.value / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-2 @md:grid-cols-2">
        {parts.map((part) => (
          <li key={part.key} className="flex min-w-0 items-start gap-2.5 rounded-[16px] border border-line bg-surface/70 px-3.5 py-3">
            <span aria-hidden className={cn("mt-1.5 h-2.5 w-2.5 flex-none rounded-[3px]", part.color)} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 @md:gap-1">
              <span className="flex items-baseline justify-between gap-2 @md:flex-col @md:items-start @md:gap-0.5">
                <span className="text-[13px] text-muted">{part.label}</span>
                <span className="money text-[16px] font-semibold text-ink @lg:text-[18px]">{formatCurrencyBRL(part.value)}</span>
              </span>
              <span className="text-[12px] text-faint">
                {Math.round((part.value / total) * 100)}%
                {part.detail && ` · ${part.detail}`}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
