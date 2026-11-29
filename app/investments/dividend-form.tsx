"use client";

import { useState } from "react";

import { setManualDividendAction } from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { monthLabel, monthName } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";
import type { Asset } from "@/types/asset";
import type { MonthKey } from "@/types/month";

const toDigits = (amount: number | undefined) => (amount ? String(Math.round(amount * 100)) : "");

interface DividendFormProps {
  month: MonthKey;
  assets: Asset[];
  onClose: () => void;
}

/** Anota quanto um ativo pagou no mês: para quando a brapi não informa (ou o plano não inclui). */
export function DividendForm({ month, assets, onClose }: DividendFormProps) {
  const sorted = [...assets].sort((a, b) => a.ticker.localeCompare(b.ticker));
  const [assetId, setAssetId] = useState(sorted[0]?.id ?? "");
  const saved = assets.find((asset) => asset.id === assetId)?.manualDividends[month];
  const [value, setValue] = useState(() => toDigits(sorted[0]?.manualDividends[month]));
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  function choose(id: string) {
    setAssetId(id);
    setError(undefined);
    setValue(toDigits(assets.find((asset) => asset.id === id)?.manualDividends[month]));
  }

  async function save(amount: number) {
    setIsSaving(true);
    const result = await setManualDividendAction({ assetId, month, amount });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onClose();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const amount = parseCurrencyInput(value);
        if (amount === 0) setError("Informe um valor maior que zero");
        else void save(amount);
      }}
      noValidate
      className="flex flex-1 flex-col gap-4"
    >
      <FormField label="Ativo" htmlFor="dividend-asset">
        {/* 16px: menor que isso faz o iOS dar zoom. */}
        <select
          id="dividend-asset"
          value={assetId}
          onChange={(event) => choose(event.target.value)}
          className="h-12 w-full cursor-pointer rounded-[14px] bg-sunken px-3 text-[16px] text-ink ring-1 ring-inset ring-line"
        >
          {sorted.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.ticker}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label={`Recebido em ${monthName(month)}`} htmlFor="dividend-amount" error={error}>
        <CurrencyInput
          id="dividend-amount"
          autoFocus
          value={value}
          onValueChange={setValue}
          className="money font-semibold"
        />
      </FormField>
      <p className="text-[13px] text-muted">
        É o total que o ativo pagou em {monthLabel(month)}. Ele substitui, só neste mês, o que a brapi informar para o
        mesmo ativo.
      </p>
      <div className="mt-auto flex flex-col gap-4">
        {saved !== undefined && (
          <div className="border-t border-line pt-4">
            <Button variant="danger" size="sm" onClick={() => void save(0)} disabled={isSaving}>
              Apagar a anotação do mês
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" size="lg" disabled={isSaving}>
            Salvar
          </Button>
          <Button variant="outline" size="lg" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </form>
  );
}
