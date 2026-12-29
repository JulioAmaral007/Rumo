"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useController, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { addOperationAction } from "@/actions/asset.actions";
import { Button } from "@/components/ui/button";
import { isDateValue, todayDateValue } from "@/lib/month";
import * as assetService from "@/services/asset.service";
import type { Asset } from "@/types/asset";

import { isPricedInDollars } from "./asset-format";
import { DollarConverter } from "./dollar-converter";
import { FormActions } from "./form-actions";
import { OperationFields, operationFieldsSchema, readOperationAmounts, toOperationInput, type OperationFieldValues } from "./operation-fields";
import { OperationPreview } from "./operation-preview";
import { OperationTypePicker, type OperationType } from "./operation-type-picker";

interface NewOperationFormProps {
  asset: Asset;
  /** O preço de hoje: já vem no campo de preço e é com ele que a prévia mede o resultado. */
  currentPrice: number;
  /** Falso quando o preço atual é só o preço médio: a prévia não compara resultado. */
  hasMarketPrice: boolean;
  onClose: () => void;
  onDeleteAsset: () => void;
}

/** Registrar uma compra ou venda: o tipo, os três campos, o efeito na posição e, no rodapé, também a exclusão do ativo. */
export function NewOperationForm({ asset, currentPrice, hasMarketPrice, onClose, onDeleteAsset }: NewOperationFormProps) {
  const [type, setType] = useState<OperationType>("buy");
  const [error, setError] = useState<string | undefined>();
  const defaults = { date: todayDateValue(), quantity: "", price: currentPrice > 0 ? String(Math.round(currentPrice * 100)) : "" };
  const { register, control, handleSubmit, formState, reset } = useForm<OperationFieldValues>({
    resolver: zodResolver(operationFieldsSchema),
    defaultValues: defaults,
  });
  const price = useController({ control, name: "price" });
  const date = useController({ control, name: "date" });
  const typed = useWatch({ control });

  const amounts = readOperationAmounts({ quantity: typed.quantity ?? "", price: typed.price ?? "" });
  const typedDate = typed.date ?? "";
  const preview =
    amounts && isDateValue(typedDate)
      ? assetService.previewOperation(asset.operations, { type, date: typedDate, ...amounts }, currentPrice)
      : null;

  async function onSubmit(data: OperationFieldValues) {
    const result = await addOperationAction(asset.id, toOperationInput(data, type));
    setError(result.error);
    if (result.error) return;
    reset(defaults);
    toast.success(type === "buy" ? "Compra registrada." : "Venda registrada.");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <div>
        <p className="eyebrow mb-1.5">Registrar compra ou venda</p>
        <OperationTypePicker value={type} onChange={setType} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
        <OperationFields
          idPrefix="operation"
          priceField={price.field}
          priceRef={price.field.ref}
          dateField={date.field}
          dateRef={date.field.ref}
          quantityField={register("quantity")}
          errors={formState.errors}
          dateClassName="col-span-2 sm:col-span-1"
        />
      </div>

      {isPricedInDollars(asset) && (
        <DollarConverter idPrefix="operation" date={typedDate} onConvert={price.field.onChange} />
      )}

      <OperationPreview type={type} assetClass={asset.assetClass} preview={preview} hasMarketPrice={hasMarketPrice} />

      {error && (
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}

      <FormActions
        submitLabel={type === "buy" ? "Registrar compra" : "Registrar venda"}
        isSubmitting={formState.isSubmitting}
        onCancel={onClose}
        cancelLabel="Fechar"
        leading={
          <Button variant="danger" onClick={onDeleteAsset} className="max-sm:h-10 max-sm:ring-0">
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir o ativo e o histórico
          </Button>
        }
      />
    </form>
  );
}
