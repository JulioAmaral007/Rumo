"use client";

import { useState } from "react";
import { Check, Plus, Trash2, TriangleAlert } from "lucide-react";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { cn, formatCurrencyBRL, parseCurrencyInput } from "@/lib/utils";
import { MAX_RECEIPT_ITEMS, resolveUnitPrice, type DraftItem } from "@/services/receipt-photo.service";

const formatQuantity = (quantity: number) => quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
/** "0,452" ou "0.452"; `null` enquanto não for uma quantidade maior que zero. */
function parseQuantity(text: string): number | null {
  const value = Number(text.replace(",", ".").trim());
  return Number.isFinite(value) && value > 0 ? value : null;
}

interface ItemEditorProps {
  item: DraftItem;
  onChange: (item: DraftItem) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Os campos de uma linha. Cada mudança válida já vale: lançar a nota com a linha aberta não perde o que foi digitado. */
function ItemEditor({ item, onChange, onRemove, onClose }: ItemEditorProps) {
  const [quantity, setQuantity] = useState(() => formatQuantity(item.quantity));
  const [total, setTotal] = useState(() => String(Math.round(item.total * 100)));
  const prefix = `receipt-item-${item.id}`;

  function update(next: Partial<Pick<DraftItem, "name" | "quantity" | "total">>) {
    const merged = { ...item, ...next };
    onChange({ ...merged, unitPrice: resolveUnitPrice(merged.quantity, merged.total, item.unitPrice) });
  }

  return (
    <div className="flex flex-col gap-3 py-3">
      <FormField label="Produto" htmlFor={`${prefix}-name`}>
        <Input
          id={`${prefix}-name`}
          value={item.name}
          maxLength={120}
          autoComplete="off"
          onChange={(event) => update({ name: event.target.value })}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label={`Quantidade (${item.unit})`} htmlFor={`${prefix}-quantity`}>
          <Input
            id={`${prefix}-quantity`}
            inputMode="decimal"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              const parsed = parseQuantity(event.target.value);
              if (parsed !== null) update({ quantity: parsed });
            }}
          />
        </FormField>
        <FormField label="Total da linha" htmlFor={`${prefix}-total`}>
          <CurrencyInput
            id={`${prefix}-total`}
            value={total}
            className="money"
            onValueChange={(value) => {
              setTotal(value);
              update({ total: parseCurrencyInput(value) });
            }}
          />
        </FormField>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button variant="danger" onClick={onRemove}>
          <Trash2 className="h-4 w-4" aria-hidden />
          Remover item
        </Button>
        <Button variant="outline" onClick={onClose}>
          <Check className="h-4 w-4" aria-hidden />
          Pronto
        </Button>
      </div>
    </div>
  );
}

interface ReceiptItemEditorProps {
  items: DraftItem[];
  onChange: (items: DraftItem[]) => void;
}

/**
 * Os itens lidos, para conferir: um toque abre a linha para corrigir nome, quantidade ou total. As linhas de que a IA
 * não teve certeza vêm marcadas em âmbar; "Pronto" tira a marca.
 */
export function ReceiptItemEditor({ items, onChange }: ReceiptItemEditorProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  const replace = (next: DraftItem) => onChange(items.map((item) => (item.id === next.id ? next : item)));

  function add() {
    const item: DraftItem = {
      id: crypto.randomUUID(),
      code: "",
      name: "",
      quantity: 1,
      unit: "UN",
      unitPrice: 0,
      total: 0,
      unsure: false,
    };
    onChange([...items, item]);
    setOpenId(item.id);
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="scroll-pill flex max-h-80 flex-col divide-y divide-line overflow-y-auto rounded-[16px] bg-sunken px-4">
        {items.map((item) =>
          item.id === openId ? (
            <li key={item.id}>
              <ItemEditor
                item={item}
                onChange={replace}
                onRemove={() => {
                  onChange(items.filter((other) => other.id !== item.id));
                  setOpenId(null);
                }}
                onClose={() => {
                  replace({ ...item, unsure: false });
                  setOpenId(null);
                }}
              />
            </li>
          ) : (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setOpenId(item.id)}
                aria-label={`Corrigir ${item.name || "item sem nome"}`}
                className="flex w-full cursor-pointer items-start justify-between gap-3 py-2.5 text-left text-[12.5px]"
              >
                <span className="min-w-0">
                  <span className={cn("block", item.name ? "text-ink" : "text-faint")}>{item.name || "Sem nome"}</span>
                  <span className="text-[12px] text-faint">
                    {formatQuantity(item.quantity)} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                  </span>
                  {item.unsure && (
                    <span className="mt-1 flex items-center gap-1 text-[12px] font-medium text-bad">
                      <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
                      Confira esta linha
                    </span>
                  )}
                </span>
                <span className="money flex-none font-semibold text-ink">{formatCurrencyBRL(item.total)}</span>
              </button>
            </li>
          )
        )}
      </ul>
      {items.length < MAX_RECEIPT_ITEMS && (
        <Button variant="ghost" onClick={add} className="self-start">
          <Plus className="h-4 w-4" aria-hidden />
          Adicionar item
        </Button>
      )}
    </div>
  );
}
