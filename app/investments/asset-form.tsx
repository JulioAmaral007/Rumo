"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm } from "react-hook-form";
import { z } from "zod";

import { addAssetAction } from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { todayDateValue } from "@/lib/month";
import { ASSET_CLASSES, CRYPTO_PATTERN, TICKER_PATTERN } from "@/schemas/asset.schema";
import type { AssetClass } from "@/types/asset";

import { CLASS_INFO } from "./asset-format";
import { OperationFields, operationFieldsSchema, toOperationInput } from "./operation-fields";

const PLACEHOLDERS: Record<AssetClass, string> = {
  stock: "Ex.: PETR4",
  fii: "Ex.: MXRF11",
  etf: "Ex.: BOVA11",
  treasury: "Ex.: Tesouro IPCA+ 2035",
  crypto: "Ex.: BTC",
};

const CLASS_OPTIONS = ASSET_CLASSES.map((value) => ({ value, label: CLASS_INFO[value].short }));

const formSchema = operationFieldsSchema.extend({
  ticker: z.string().trim().min(1, "Informe o código ou o nome").max(60, "Use no máximo 60 caracteres"),
});

type FormValues = z.infer<typeof formSchema>;

/** Um ativo novo entra com a primeira compra. Um código já cadastrado ganha mais uma. */
export function AssetForm({ onClose }: { onClose: () => void }) {
  const [assetClass, setAssetClass] = useState<AssetClass>("stock");
  const [error, setError] = useState<string | undefined>();
  const isTreasury = assetClass === "treasury";
  const isCrypto = assetClass === "crypto";
  const { register, control, handleSubmit, formState, setError: setFieldError } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { ticker: "", date: todayDateValue(), quantity: "", price: "" },
  });

  const price = useController({ control, name: "price" });
  const date = useController({ control, name: "date" });

  async function onSubmit(data: FormValues) {
    const pattern = isCrypto ? CRYPTO_PATTERN : TICKER_PATTERN;
    if (!isTreasury && !pattern.test(data.ticker.toUpperCase())) {
      setFieldError("ticker", {
        message: isCrypto ? "Use a sigla da moeda, como BTC ou ETH" : "Use o código da B3, como PETR4 ou MXRF11",
      });
      return;
    }
    const result = await addAssetAction({
      assetClass,
      ticker: data.ticker,
      operation: toOperationInput(data, "buy"),
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    onClose();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-4">
      <div className="self-start">
        <SegmentedControl aria-label="Categoria" options={CLASS_OPTIONS} value={assetClass} onChange={setAssetClass} />
      </div>
      <FormField
        label={isTreasury ? "Nome do título" : isCrypto ? "Sigla da moeda" : "Código na B3"}
        htmlFor="asset-ticker"
        error={formState.errors.ticker?.message}
      >
        <Input
          id="asset-ticker"
          autoFocus
          autoComplete="off"
          autoCapitalize={isTreasury ? "sentences" : "characters"}
          spellCheck={false}
          placeholder={PLACEHOLDERS[assetClass]}
          className={isTreasury ? undefined : "uppercase placeholder:normal-case"}
          {...register("ticker")}
        />
      </FormField>
      <OperationFields
        idPrefix="asset"
        priceField={price.field}
        dateField={date.field}
        quantityField={register("quantity")}
        errors={formState.errors}
      />
      <p className="text-[13px] text-muted">
        {isTreasury
          ? "O Tesouro não tem cotação automática no app: atualize o preço do título quando quiser, tocando nele."
          : isCrypto
            ? "Cripto não tem cotação automática no app: informe o preço pago por unidade em reais e atualize o preço atual quando quiser, tocando no ativo. Aceita frações, como 0,0025."
            : "Registre a compra com a data certa: é a quantidade que você tinha na data-com que define cada provento."}
      </p>
      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2.5">
        <Button type="submit" size="lg" disabled={formState.isSubmitting}>
          Adicionar
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
