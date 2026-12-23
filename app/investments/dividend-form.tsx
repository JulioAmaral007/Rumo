"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";

import { setManualDividendAction } from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { monthLabel, monthName } from "@/lib/month";
import { formatCurrencyBRL, parseCurrencyInput, round2 } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import type { Asset, DividendPayment } from "@/types/asset";
import type { DividendEvent } from "@/types/market";
import type { MonthKey } from "@/types/month";

import { AssetChips } from "./asset-chips";
import { formatQuantity, formatRate } from "./asset-format";
import { FormActions } from "./form-actions";

const toDigits = (amount: number | undefined) => (amount ? String(Math.round(amount * 100)) : "");

interface DividendFormProps {
  month: MonthKey;
  assets: Asset[];
  /** Os pagamentos do mês (da brapi e anotados): é o que o mês já tem antes desta anotação. */
  payments: DividendPayment[];
  /** O que a brapi trouxe, para mostrar o que ela previa para o ativo escolhido. */
  events: DividendEvent[];
  onClose: () => void;
}

/** "30 × R$ 0,095 = R$ 2,85": o que a brapi prevê para o ativo, com a conta à vista. */
function describeFetched({ amount, parts }: NonNullable<ReturnType<typeof assetService.getFetchedDividend>>): string {
  const [only] = parts;
  if (only && parts.length === 1) {
    return `${formatQuantity(only.quantity)} × ${formatRate(only.rate)} = ${formatCurrencyBRL(amount)}`;
  }
  return `${parts.length} pagamentos somam ${formatCurrencyBRL(amount)}`;
}

interface MonthBarProps {
  ticker: string;
  /** O que os outros ativos pagam no mês. */
  others: number;
  /** O que está digitado para este. */
  typed: number;
  /** O total do mês antes desta anotação. */
  before: number;
}

/** O mês com a anotação dentro: os outros ativos (cheio), este (listrado) e o que sobra do total de antes (claro). */
function MonthBar({ ticker, others, typed, before }: MonthBarProps) {
  const after = round2(others + typed);
  const scale = Math.max(before, after);
  const rest = round2(scale - after);

  return (
    <section aria-label="Proventos do mês" className="rounded-[18px] bg-sunken p-4">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[13px] text-muted" aria-live="polite">
        <span>Proventos do mês</span>
        <span>
          <strong className="money text-[15px] font-semibold text-ink">{formatCurrencyBRL(after)}</strong>
          {rest > 0 && <> de {formatCurrencyBRL(scale)}</>}
        </span>
      </p>
      {scale > 0 && (
        <div aria-hidden className="mt-2.5 flex h-2.5 gap-[3px] overflow-hidden rounded-full">
          {others > 0 && <span className="basis-0 rounded-[3px] bg-surplus motion-size" style={{ flexGrow: others }} />}
          {typed > 0 && <span className="hatch-new basis-0 rounded-[3px] bg-surplus motion-size" style={{ flexGrow: typed }} />}
          {rest > 0 && <span className="basis-0 rounded-[3px] bg-planned motion-size" style={{ flexGrow: rest }} />}
        </div>
      )}
      <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-surplus" aria-hidden /> Outros ativos
        </span>
        <span className="flex items-center gap-1.5">
          <span className="hatch-new h-2.5 w-2.5 rounded-[3px] bg-surplus ring-1 ring-inset ring-surplus" aria-hidden /> {ticker}, o que você digita
        </span>
      </p>
    </section>
  );
}

/** Anota quanto um ativo pagou no mês: para quando a brapi não informa (ou o plano não inclui). */
export function DividendForm({ month, assets, payments, events, onClose }: DividendFormProps) {
  const sorted = useMemo(() => [...assets].sort((a, b) => a.ticker.localeCompare(b.ticker)), [assets]);
  const [assetId, setAssetId] = useState(sorted[0]?.id ?? "");
  const asset = assets.find((item) => item.id === assetId);
  const saved = asset?.manualDividends[month];
  const [value, setValue] = useState(() => toDigits(sorted[0]?.manualDividends[month]));
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const fetched = asset ? assetService.getFetchedDividend(asset, events, month) : null;
  const typed = parseCurrencyInput(value);
  const monthTotal = round2(payments.reduce((total, payment) => total + payment.amount, 0));
  const ofAsset = round2(payments.filter((payment) => payment.assetId === assetId).reduce((total, payment) => total + payment.amount, 0));

  function choose(id: string) {
    setAssetId(id);
    setError(undefined);
    setValue(toDigits(assets.find((item) => item.id === id)?.manualDividends[month]));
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
        if (typed === 0) setError("Informe um valor maior que zero");
        else void save(typed);
      }}
      noValidate
      className="flex flex-1 flex-col gap-5"
    >
      <div>
        <p className="eyebrow mb-1.5">Ativo</p>
        <AssetChips
          assets={sorted}
          value={assetId}
          onChange={choose}
          isMarked={(item) => item.manualDividends[month] !== undefined}
          markLabel="já tem anotação neste mês"
        />
      </div>

      <div>
        <FormField
          label={`Recebido em ${monthName(month)}`}
          htmlFor="dividend-amount"
          error={error}
          labelClassName="max-sm:text-center"
        >
          <CurrencyInput
            id="dividend-amount"
            autoFocus
            value={value}
            onValueChange={(next) => {
              setValue(next);
              setError(undefined);
            }}
            wrapperClassName="max-sm:h-auto max-sm:justify-center max-sm:bg-transparent max-sm:py-1 max-sm:ring-0"
            className="money font-semibold max-sm:text-center max-sm:text-[38px] max-sm:leading-tight max-sm:tracking-tight"
          />
        </FormField>
        {fetched && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted max-sm:justify-center">
            <span>A brapi previa {describeFetched(fetched)}</span>
            {toDigits(fetched.amount) !== value && (
              <Button variant="ghost" size="sm" onClick={() => setValue(toDigits(fetched.amount))} className="h-8 px-2.5">
                Usar esse valor
              </Button>
            )}
          </p>
        )}
      </div>

      <p className="text-[12.5px] text-muted">
        É o total que o ativo pagou em {monthLabel(month)}. Ele substitui, só neste mês, o que a brapi informar para o
        mesmo ativo.
      </p>

      <MonthBar ticker={asset?.ticker ?? ""} others={round2(Math.max(monthTotal - ofAsset, 0))} typed={typed} before={monthTotal} />

      <FormActions
        submitLabel="Salvar provento"
        isSubmitting={isSaving}
        onCancel={onClose}
        leading={
          saved !== undefined ? (
            <Button variant="danger" size="sm" onClick={() => void save(0)} disabled={isSaving} className="max-sm:h-10 max-sm:ring-0">
              <Trash2 className="h-4 w-4" aria-hidden /> Apagar a anotação do mês
            </Button>
          ) : undefined
        }
      />
    </form>
  );
}
