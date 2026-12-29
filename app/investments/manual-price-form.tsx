"use client";

import { useState } from "react";
import { toast } from "sonner";

import { setManualPriceAction } from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { todayDateValue } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";
import type { Asset } from "@/types/asset";

import { isPricedInDollars } from "./asset-format";
import { DollarConverter } from "./dollar-converter";

/** O preço digitado, para o que não tem preço automático (ou quando ele não vem): só aparece quando faz diferença. */
export function ManualPriceForm({ asset }: { asset: Asset }) {
  const [value, setValue] = useState(asset.manualPrice ? String(Math.round(asset.manualPrice.price * 100)) : "");
  const [error, setError] = useState<string | undefined>();
  const isTreasury = asset.assetClass === "treasury";
  const isCrypto = asset.assetClass === "crypto";
  const isInternational = asset.assetClass === "international";

  async function save(price: number | null) {
    const result = await setManualPriceAction(asset.id, price, todayDateValue());
    setError(result.error);
    if (result.error) return;
    if (price === null) setValue("");
    toast.success(price === null ? "Preço digitado apagado." : "Preço atualizado.");
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save(parseCurrencyInput(value));
      }}
      noValidate
      className="flex flex-col gap-3 rounded-[20px] ring-1 ring-inset ring-line p-4 sm:p-5"
    >
      <FormField
        label={isTreasury ? "Preço atual do título" : isCrypto || isInternational ? "Preço atual por unidade" : "Preço digitado"}
        htmlFor="manual-price"
        error={error}
      >
        <CurrencyInput id="manual-price" value={value} onValueChange={setValue} className="money font-semibold" />
      </FormField>
      <p className="text-[12.5px] text-muted">
        {isTreasury
          ? "O preço de venda de um título, como aparece no Tesouro Direto. Só vale quando o app não acha o título no Tesouro."
          : isCrypto
            ? "Quanto vale uma unidade (1 BTC, por exemplo) em reais. Só vale quando não há preço automático."
            : isInternational
              ? "Quanto vale uma unidade em reais, já convertida do dólar, como aparece na corretora."
              : "Só vale quando a brapi não traz a cotação deste código."}
      </p>
      {isPricedInDollars(asset) && <DollarConverter idPrefix="manual-price" date={todayDateValue()} onConvert={setValue} />}
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" variant="outline" disabled={parseCurrencyInput(value) === 0}>
          Atualizar preço
        </Button>
        {asset.manualPrice && (
          <Button variant="ghost" onClick={() => void save(null)}>
            Apagar
          </Button>
        )}
      </div>
    </form>
  );
}
