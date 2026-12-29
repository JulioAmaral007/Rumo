"use client";

import { useState } from "react";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { dayMonthLabel, isDateValue, todayDateValue } from "@/lib/month";
import { formatCurrencyBRL, parseCurrencyInput } from "@/lib/utils";
import { convertDollars } from "@/services/economy.service";
import type { DollarRate } from "@/types/economy";

import { formatRate } from "./asset-format";
import { useMarketData } from "./use-market-data";

const dollarFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" });
const formatDollars = (value: number) => dollarFormat.format(value);

interface DollarConverterProps {
  idPrefix: string;
  /** O dia do preço: uma compra antiga usa o câmbio daquele dia, não o de hoje. */
  date: string;
  /** O preço em reais, no formato do `CurrencyInput` (centavos, só dígitos). */
  onConvert: (price: string) => void;
}

/** Um preço em dólar vira reais pelo câmbio do Banco Central e, com um toque, vai para o campo de preço. */
export function DollarConverter({ idPrefix, date, onConvert }: DollarConverterProps) {
  const [typed, setTyped] = useState("");
  const isValidDate = isDateValue(date) && date <= todayDateValue();
  const { data, isLoading, failed } = useMarketData<DollarRate>(isValidDate ? `/api/dollar?date=${date}` : null);
  // Ao trocar a data, a cotação anterior continua até a nova chegar: ela é de outro dia e não vale aqui.
  const dollar = isLoading || failed ? null : data;
  const dollars = parseCurrencyInput(typed);
  const converted = dollar && dollars > 0 ? convertDollars(dollars, dollar.rate) : 0;
  const id = `${idPrefix}-dollar`;

  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-sunken p-4">
      <FormField label="Tem o preço em dólar?" htmlFor={id}>
        <CurrencyInput
          id={id}
          value={typed}
          onValueChange={setTyped}
          format={formatDollars}
          placeholder="US$ 0,00"
          autoComplete="off"
          aria-describedby={`${id}-note`}
          className="money font-semibold"
        />
      </FormField>
      <p id={`${id}-note`} aria-live="polite" className="money text-[12.5px] text-muted">
        {dollar
          ? `Dólar do Banco Central em ${dayMonthLabel(dollar.date)}: ${formatRate(dollar.rate)}. Não inclui o IOF nem a taxa da corretora.`
          : failed
            ? "O Banco Central não respondeu agora. Informe o preço já em reais."
            : isValidDate
              ? "Buscando o dólar do dia…"
              : "Escolha a data para buscar o dólar do dia."}
      </p>
      {converted > 0 && (
        <Button variant="outline" onClick={() => onConvert(String(Math.round(converted * 100)))} className="self-start">
          Usar {formatCurrencyBRL(converted)}
        </Button>
      )}
    </div>
  );
}
