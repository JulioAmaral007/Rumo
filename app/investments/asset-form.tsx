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
import { Select } from "@/components/ui/select";
import { todayDateValue } from "@/lib/month";
import { ASSET_CLASSES, INTERNATIONAL_KINDS, getTickerRule } from "@/schemas/asset.schema";
import type { AssetClass, InternationalKind } from "@/types/asset";

import { CLASS_INFO, INTERNATIONAL_KIND_INFO } from "./asset-format";
import { OperationFields, operationFieldsSchema, toOperationInput } from "./operation-fields";

const PLACEHOLDERS: Record<Exclude<AssetClass, "international">, string> = {
  stock: "Ex.: PETR4",
  fii: "Ex.: MXRF11",
  etf: "Ex.: BOVA11",
  treasury: "Ex.: Tesouro IPCA+ 2035",
  crypto: "Ex.: BTC",
};

// "ETF" é o da B3 (com cotação da brapi); o do exterior entra em "Exterior", com o tipo ETF. Os dois contam como
// internacionais nos limites da carteira.
const CLASS_OPTIONS = ASSET_CLASSES.map((value) => ({ value, label: CLASS_INFO[value].short }));

const KIND_OPTIONS = INTERNATIONAL_KINDS.map((value) => ({ value, label: INTERNATIONAL_KIND_INFO[value].label }));

const formSchema = operationFieldsSchema.extend({
  ticker: z.string().trim().min(1, "Informe o código ou o nome").max(60, "Use no máximo 60 caracteres"),
});

type FormValues = z.infer<typeof formSchema>;

/** Um ativo novo entra com a primeira compra. Um código já cadastrado ganha mais uma. */
export function AssetForm({ onClose }: { onClose: () => void }) {
  const [assetClass, setAssetClass] = useState<AssetClass>("stock");
  const [internationalKind, setInternationalKind] = useState<InternationalKind>("etf");
  const [error, setError] = useState<string | undefined>();
  const isTreasury = assetClass === "treasury";
  const isCrypto = assetClass === "crypto";
  const isInternational = assetClass === "international";
  const { register, control, handleSubmit, formState, setError: setFieldError } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { ticker: "", date: todayDateValue(), quantity: "", price: "" },
  });

  const price = useController({ control, name: "price" });
  const date = useController({ control, name: "date" });

  async function onSubmit(data: FormValues) {
    const rule = getTickerRule(assetClass);
    if (rule && !rule.pattern.test(data.ticker.toUpperCase())) {
      setFieldError("ticker", { message: rule.message });
      return;
    }
    const result = await addAssetAction({
      assetClass,
      ticker: data.ticker,
      internationalKind: isInternational ? internationalKind : null,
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
      {isInternational && (
        <FormField label="Tipo do ativo" htmlFor="asset-kind">
          <Select
            id="asset-kind"
            value={internationalKind}
            options={KIND_OPTIONS}
            onChange={(value) => setInternationalKind(value as InternationalKind)}
          />
        </FormField>
      )}
      <FormField
        label={isTreasury ? "Nome do título" : isCrypto ? "Sigla da moeda" : isInternational ? "Código do ativo" : "Código na B3"}
        htmlFor="asset-ticker"
        error={formState.errors.ticker?.message}
      >
        <Input
          id="asset-ticker"
          autoFocus
          autoComplete="off"
          autoCapitalize={isTreasury ? "sentences" : "characters"}
          spellCheck={false}
          placeholder={isInternational ? INTERNATIONAL_KIND_INFO[internationalKind].example : PLACEHOLDERS[assetClass]}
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
            : isInternational
              ? "Ativo do exterior (ação, ETF ou BDR) não tem cotação automática no app: informe o preço por unidade em reais, já convertido, e atualize quando quiser, tocando no ativo."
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
