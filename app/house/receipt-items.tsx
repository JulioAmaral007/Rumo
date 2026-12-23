"use client";

import { formatCurrencyBRL } from "@/lib/utils";
import type { ReceiptItem } from "@/types/house";

const formatQuantity = (quantity: number) => quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3 });

interface ReceiptItemsProps {
  items: ReceiptItem[];
}

/** Os produtos de uma nota, como o mercado imprimiu: nome, quantidade × preço e o total da linha. */
export function ReceiptItems({ items }: ReceiptItemsProps) {
  return (
    <ul className="scroll-pill flex max-h-64 flex-col divide-y divide-line overflow-y-auto rounded-[16px] bg-sunken px-4">
      {items.map((item, index) => (
        // A nota pode repetir o mesmo produto em duas linhas, e o código pode faltar: a posição completa a chave.
        <li key={`${item.code}-${index}`} className="flex items-start justify-between gap-3 py-2.5 text-[12.5px]">
          <span className="min-w-0">
            <span className="block text-ink">{item.name}</span>
            <span className="text-[12px] text-faint">
              {formatQuantity(item.quantity)} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
            </span>
          </span>
          <span className="money flex-none font-semibold text-ink">{formatCurrencyBRL(item.total)}</span>
        </li>
      ))}
    </ul>
  );
}
