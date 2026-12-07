"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm } from "react-hook-form";
import { X } from "lucide-react";
import { toast } from "sonner";

import {
  addOperationAction,
  deleteAssetAction,
  removeOperationAction,
  restoreAssetAction,
  setManualPriceAction,
} from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { dayMonthLabel, todayDateValue } from "@/lib/month";
import { formatCurrencyBRL, parseCurrencyInput } from "@/lib/utils";
import type { Asset, AssetPosition, Operation } from "@/types/asset";

import { showRemovalToast } from "../_dashboard/removal-toast";
import { CLASS_INFO, formatChange, formatQuantity, formatReference, formatSigned } from "./asset-format";
import {
  OperationFields,
  operationFieldsSchema,
  toOperationInput,
  type OperationFieldValues,
} from "./operation-fields";

const TYPE_OPTIONS = [
  { value: "buy", label: "Compra" },
  { value: "sell", label: "Venda" },
] as const;

/** "03/11/26". */
const shortDate = (date: string) => `${dayMonthLabel(date)}/${date.slice(2, 4)}`;

function describePrice({ asset, priceSource, quote }: AssetPosition): string {
  if (priceSource === "manual" && asset.manualPrice) return `digitado em ${shortDate(asset.manualPrice.date)}`;
  if (priceSource === "cost") return "sem preço atual: vale o preço médio";
  const reference = formatReference(quote?.time ?? null);
  const change = quote?.changePercent ?? null;
  return [
    reference ? `brapi, referência ${reference}` : "brapi, sem data de referência",
    change === null ? null : `${formatChange(change / 100)} no dia`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="money text-[16px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

function PositionSummary({ position }: { position: AssetPosition }) {
  return (
    <section className="rounded-[20px] bg-sunken p-4">
      {position.quote?.name && <p className="mb-2 text-[13px] text-muted">{position.quote.name}</p>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Figure label="Quantidade">{formatQuantity(position.quantity)}</Figure>
        <Figure label="Preço médio">{formatCurrencyBRL(position.averagePrice)}</Figure>
        <Figure label="Preço atual">{formatCurrencyBRL(position.price)}</Figure>
        <Figure label="Valor atual">{formatCurrencyBRL(position.value)}</Figure>
        <Figure label="Investido">{formatCurrencyBRL(position.invested)}</Figure>
        <Figure label={position.gain < 0 ? "Perda" : "Ganho"}>
          <span className={position.gain < 0 ? "text-bad" : "text-good"}>
            {formatSigned(position.gain)} ({formatChange(position.gainShare)})
          </span>
        </Figure>
      </dl>
      <p className="mt-3 text-[12px] text-muted">Preço atual: {describePrice(position)}.</p>
    </section>
  );
}

function OperationList({ asset }: { asset: Asset }) {
  async function remove(operation: Operation) {
    const kind = operation.type === "buy" ? "compra" : "venda";
    const confirmed = await confirmAction({
      title: `Apagar a ${kind}?`,
      description: `A ${kind} de ${shortDate(operation.date)} sai do histórico, e a quantidade e o preço médio do ativo são recalculados.`,
      confirmLabel: "Apagar",
      tone: "danger",
    });
    if (!confirmed) return;
    const result = await removeOperationAction(asset.id, operation.id);
    if (result.error) toast.error(result.error);
  }

  return (
    <section>
      <h3 className="eyebrow mb-1.5">Compras e vendas</h3>
      <ul>
        {[...asset.operations].reverse().map((operation) => (
          <li key={operation.id} className="flex items-center gap-3 border-t border-line py-1.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-ink">
                {operation.type === "buy" ? "Compra" : "Venda"} em {shortDate(operation.date)}
              </span>
              <span className="money block text-[12px] text-muted">
                {formatQuantity(operation.quantity)} × {formatCurrencyBRL(operation.price)}
              </span>
            </span>
            <span className="money flex-none text-[14px] font-semibold text-ink">
              {formatCurrencyBRL(operation.quantity * operation.price)}
            </span>
            {asset.operations.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void remove(operation)}
                aria-label={`Apagar a operação de ${shortDate(operation.date)}`}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NewOperationForm({ assetId }: { assetId: string }) {
  const [type, setType] = useState<"buy" | "sell">("buy");
  const [error, setError] = useState<string | undefined>();
  const defaults = { date: todayDateValue(), quantity: "", price: "" };
  const { register, control, handleSubmit, formState, reset } = useForm<OperationFieldValues>({
    resolver: zodResolver(operationFieldsSchema),
    defaultValues: defaults,
  });
  const price = useController({ control, name: "price" });
  const date = useController({ control, name: "date" });

  async function onSubmit(data: OperationFieldValues) {
    const result = await addOperationAction(assetId, toOperationInput(data, type));
    setError(result.error);
    if (result.error) return;
    reset(defaults);
    toast.success(type === "buy" ? "Compra registrada." : "Venda registrada.");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold text-ink">Registrar compra ou venda</h3>
        <SegmentedControl aria-label="Tipo de operação" options={TYPE_OPTIONS} value={type} onChange={setType} />
      </div>
      <OperationFields
        idPrefix="operation"
        priceField={price.field}
        dateField={date.field}
        quantityField={register("quantity")}
        errors={formState.errors}
      />
      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
      <Button type="submit" disabled={formState.isSubmitting} className="self-start">
        Registrar {type === "buy" ? "compra" : "venda"}
      </Button>
    </form>
  );
}

function ManualPriceForm({ asset }: { asset: Asset }) {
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
      className="flex flex-col gap-3 border-t border-line pt-4"
    >
      <FormField
        label={isTreasury ? "Preço atual do título" : isCrypto || isInternational ? "Preço atual por unidade" : "Preço digitado"}
        htmlFor="manual-price"
        error={error}
      >
        <CurrencyInput id="manual-price" value={value} onValueChange={setValue} className="money font-semibold" />
      </FormField>
      <p className="text-[13px] text-muted">
        {isTreasury
          ? "O preço de venda de um título, como aparece no Tesouro Direto ou na corretora."
          : isCrypto
            ? "Quanto vale uma unidade (1 BTC, por exemplo) em reais, como aparece na corretora."
            : isInternational
              ? "Quanto vale uma unidade em reais, já convertida do dólar, como aparece na corretora."
            : "Só vale quando a brapi não traz a cotação deste código."}
      </p>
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

interface AssetDetailsProps {
  asset: Asset;
  /** `null` num ativo já vendido por inteiro. */
  position: AssetPosition | null;
  /** Fecha o painel: sem isso, o "Desfazer" o reabriria sozinho. */
  onDelete: () => void;
}

/** O painel de um ativo: a posição, as operações, o preço digitado e a exclusão. */
export function AssetDetails({ asset, position, onDelete }: AssetDetailsProps) {
  async function handleDelete() {
    const deleting = deleteAssetAction(asset.id);
    onDelete();
    const result = await deleting;
    // Por aviso: a linha, e este painel com ela, saem da tela antes de o banco responder.
    if (!result.removed) {
      toast.error(result.error);
      return;
    }
    showRemovalToast(`“${asset.ticker}” excluído.`, result.removed, restoreAssetAction);
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="-mt-3 text-[13px] text-muted">{CLASS_INFO[asset.assetClass].label}</p>
      {position ? (
        <PositionSummary position={position} />
      ) : (
        <p className="rounded-[20px] bg-sunken p-4 text-[13px] text-muted">
          Vendido por inteiro: não conta mais na carteira. Os proventos de quando você o tinha continuam.
        </p>
      )}
      <OperationList asset={asset} />
      <NewOperationForm assetId={asset.id} />
      {/* Quando há cotação, o preço digitado não é usado: o campo só aparece se fizer diferença. */}
      {position && (position.priceSource !== "quote" || asset.manualPrice) && <ManualPriceForm asset={asset} />}
      <div className="border-t border-line pt-4">
        <Button variant="danger" size="sm" onClick={() => void handleDelete()}>
          Excluir o ativo e o histórico
        </Button>
      </div>
    </div>
  );
}
