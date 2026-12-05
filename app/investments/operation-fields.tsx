"use client";

import type { UseControllerReturn, UseFormRegisterReturn } from "react-hook-form";
import { z } from "zod";

import { FormField } from "@/components/forms/form-field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { isDateValue, todayDateValue } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";

import { parseQuantity } from "./asset-format";

/** Os campos de uma compra ou venda, ainda como texto. */
export const operationFieldsSchema = z.object({
  date: z
    .string()
    .refine(isDateValue, "Informe a data")
    .refine((date) => date <= todayDateValue(), "A data não pode ser no futuro"),
  quantity: z.string().refine((value) => parseQuantity(value) > 0, "Informe a quantidade"),
  price: z.string().refine((value) => parseCurrencyInput(value) > 0, "Informe o preço"),
});

export type OperationFieldValues = z.infer<typeof operationFieldsSchema>;

export function toOperationInput(values: OperationFieldValues, type: "buy" | "sell") {
  return {
    type,
    date: values.date,
    quantity: parseQuantity(values.quantity),
    price: parseCurrencyInput(values.price),
  };
}

interface OperationFieldsProps {
  /** Prefixo dos `id`, para os campos de formulários diferentes não se confundirem. */
  idPrefix: string;
  /** De `useController`: o valor é mascarado como dinheiro. */
  priceField: Pick<UseControllerReturn<OperationFieldValues, "price">["field"], "ref" | "value" | "onChange" | "onBlur">;
  /** De `useController`: o valor é a data "YYYY-MM-DD". */
  dateField: Pick<UseControllerReturn<OperationFieldValues, "date">["field"], "ref" | "value" | "onChange" | "onBlur">;
  quantityField: UseFormRegisterReturn;
  errors: Partial<Record<keyof OperationFieldValues, { message?: string }>>;
}

export function OperationFields({ idPrefix, priceField, dateField, quantityField, errors }: OperationFieldsProps) {
  return (
    <>
      <FormField label="Data" htmlFor={`${idPrefix}-date`} error={errors.date?.message}>
        <DatePicker
          ref={dateField.ref}
          id={`${idPrefix}-date`}
          value={dateField.value}
          onChange={dateField.onChange}
          onBlur={dateField.onBlur}
          max={todayDateValue()}
          aria-invalid={!!errors.date}
        />
      </FormField>
      <div className="grid gap-4 @xs:grid-cols-2">
        <FormField label="Quantidade" htmlFor={`${idPrefix}-quantity`} error={errors.quantity?.message}>
          <Input
            id={`${idPrefix}-quantity`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            {...quantityField}
          />
        </FormField>
        <FormField label="Preço de cada um" htmlFor={`${idPrefix}-price`} error={errors.price?.message}>
          <CurrencyInput
            ref={priceField.ref}
            id={`${idPrefix}-price`}
            value={priceField.value}
            onValueChange={priceField.onChange}
            onBlur={priceField.onBlur}
            className="money font-semibold"
          />
        </FormField>
      </div>
    </>
  );
}
