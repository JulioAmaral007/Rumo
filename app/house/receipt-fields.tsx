"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";

import { FormField } from "@/components/forms/form-field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { isValidAccessKey, type ReceiptDraft } from "@/services/receipt-photo.service";

/** 44 dígitos em grupos de 4, como no cupom: fica fácil comparar com o papel. */
const groupKey = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, "$1 ");
const KEY_LENGTH = 44;

interface ReceiptFieldsProps {
  draft: ReceiptDraft;
  /** O total em centavos, como o campo de dinheiro guarda. */
  totalDigits: string;
  onDraftChange: (change: Partial<ReceiptDraft>) => void;
  onTotalChange: (digits: string) => void;
}

/** O cabeçalho da nota lida: mercado, data, total pago e a chave de acesso (opcional). */
export function ReceiptFields({ draft, totalDigits, onDraftChange, onTotalChange }: ReceiptFieldsProps) {
  const key = draft.accessKey;
  const isKeyValid = key.length === KEY_LENGTH && isValidAccessKey(key);

  return (
    <div className="@container flex flex-col gap-3">
      <FormField label="Mercado" htmlFor="receipt-store">
        <Input
          id="receipt-store"
          value={draft.storeName}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onDraftChange({ storeName: event.target.value })}
        />
      </FormField>
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <FormField label="Data" htmlFor="receipt-date">
          <DatePicker id="receipt-date" value={draft.date} onChange={(date) => onDraftChange({ date, isDateRead: true })} />
        </FormField>
        <FormField label="Total pago" htmlFor="receipt-total">
          <CurrencyInput id="receipt-total" value={totalDigits} onValueChange={onTotalChange} className="money font-semibold" />
        </FormField>
      </div>
      {!draft.isDateRead && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-bad">
          <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
          A data não deu para ler e ficou a de hoje. Confira.
        </p>
      )}

      <FormField label="Chave de acesso (opcional)" htmlFor="receipt-key">
        <Input
          id="receipt-key"
          inputMode="numeric"
          autoComplete="off"
          value={groupKey(key)}
          placeholder="44 números, embaixo do QR code"
          aria-describedby="receipt-key-status"
          className="money"
          onChange={(event) => onDraftChange({ accessKey: event.target.value.replace(/\D/g, "").slice(0, KEY_LENGTH) })}
        />
      </FormField>
      <p id="receipt-key-status" className="-mt-1 text-[12px] leading-relaxed" aria-live="polite">
        {key === "" ? (
          <span className="text-faint">Sem a chave a nota entra igual, só que o app não barra a mesma nota lançada duas vezes.</span>
        ) : isKeyValid ? (
          <span className="flex items-center gap-1.5 font-medium text-good">
            <CircleCheck className="h-3.5 w-3.5 flex-none" aria-hidden />
            Chave confere.
          </span>
        ) : (
          <span className="flex items-center gap-1.5 font-medium text-bad">
            <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
            A chave não confere ({key.length} de {KEY_LENGTH} números). Corrija ou apague.
          </span>
        )}
      </p>
    </div>
  );
}
