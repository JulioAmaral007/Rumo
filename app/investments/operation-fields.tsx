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

/** A quantidade e o preço digitados, já como número; `null` enquanto algum falta ou não é número. */
export function readOperationAmounts(values: Pick<OperationFieldValues, "quantity" | "price">) {
  const quantity = parseQuantity(values.quantity);
  const price = parseCurrencyInput(values.price);
  return Number.isFinite(quantity) && quantity > 0 && price > 0 ? { quantity, price } : null;
}

interface OperationFieldsProps {
  /** Prefixo dos `id`, para os campos de formulários diferentes não se confundirem. */
  idPrefix: string;
  /**
   * De `useController`: o valor é mascarado como dinheiro. A `ref` vem à parte (`priceRef`): um objeto com `ref`
   * faz o lint (`react-hooks/refs`) tratá-lo inteiro como ref e barrar a leitura do valor no render.
   */
  priceField: Pick<UseControllerReturn<OperationFieldValues, "price">["field"], "value" | "onChange" | "onBlur">;
  priceRef: UseControllerReturn<OperationFieldValues, "price">["field"]["ref"];
  /** De `useController`: o valor é a data "YYYY-MM-DD". A `ref` vem à parte, como a do preço. */
  dateField: Pick<UseControllerReturn<OperationFieldValues, "date">["field"], "value" | "onChange" | "onBlur">;
  dateRef: UseControllerReturn<OperationFieldValues, "date">["field"]["ref"];
  quantityField: UseFormRegisterReturn;
  errors: Partial<Record<keyof OperationFieldValues, { message?: string }>>;
  /** Para a data ocupar mais colunas da grade de quem usa os campos. */
  dateClassName?: string;
}

/** Data, quantidade e preço: três campos soltos, para quem os usa dar a grade (a data primeiro, depois os outros dois). */
export function OperationFields({
  idPrefix,
  priceField,
  priceRef,
  dateField,
  dateRef,
  quantityField,
  errors,
  dateClassName,
}: OperationFieldsProps) {
  return (
    <>
      <div className={dateClassName}>
        <FormField label="Data" htmlFor={`${idPrefix}-date`} error={errors.date?.message}>
          <DatePicker
            ref={dateRef}
            id={`${idPrefix}-date`}
            value={dateField.value}
            onChange={dateField.onChange}
            onBlur={dateField.onBlur}
            max={todayDateValue()}
            aria-invalid={!!errors.date}
          />
        </FormField>
      </div>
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
          ref={priceRef}
          id={`${idPrefix}-price`}
          value={priceField.value}
          onValueChange={priceField.onChange}
          onBlur={priceField.onBlur}
          className="money font-semibold"
        />
      </FormField>
    </>
  );
}
