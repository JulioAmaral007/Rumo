"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { addAssetAction } from "@/actions/asset.actions";
import { FormField } from "@/components/forms/form-field";
import { BigMoney } from "@/components/ui/big-money";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { todayDateValue } from "@/lib/month";
import { round2 } from "@/lib/utils";
import { ASSET_CLASSES, INTERNATIONAL_KINDS, getTickerRule } from "@/schemas/asset.schema";
import * as assetService from "@/services/asset.service";
import type { AssetClass, InternationalKind } from "@/types/asset";
import type { MonthKey } from "@/types/month";

import { CLASS_INFO, INTERNATIONAL_KIND_INFO, isPricedInDollars } from "./asset-format";
import { CLASS_ICONS, RESERVE_ICON } from "./asset-icons";
import { AssetTypePicker } from "./asset-type-picker";
import { DollarConverter } from "./dollar-converter";
import { FormActions } from "./form-actions";
import { InvestmentForm } from "./investment-form";
import { OperationFields, operationFieldsSchema, readOperationAmounts, toOperationInput } from "./operation-fields";
import { PurchasePreview, type WealthSnapshot } from "./purchase-preview";

const PLACEHOLDERS: Record<Exclude<AssetClass, "international">, string> = {
  stock: "Ex.: PETR4",
  fii: "Ex.: MXRF11",
  etf: "Ex.: BOVA11",
  treasury: "Ex.: Tesouro IPCA+ 2035",
  crypto: "Ex.: BTC",
};

// "ETF" é o da B3 (com cotação da brapi); o do exterior entra em "Exterior", com o tipo ETF. Os dois contam como
// internacionais nos limites da carteira.
// A reserva de emergência (dinheiro guardado a CDI) não é um ativo com código: escolhê-la troca os campos.
const RESERVE = "reserve";
type Category = AssetClass | typeof RESERVE;

const CATEGORY_OPTIONS: { value: Category; label: string; icon: typeof RESERVE_ICON }[] = [
  ...ASSET_CLASSES.map((value) => ({ value, label: CLASS_INFO[value].short, icon: CLASS_ICONS[value] })),
  { value: RESERVE, label: "Reserva", icon: RESERVE_ICON },
];

const KIND_OPTIONS = INTERNATIONAL_KINDS.map((value) => ({ value, label: INTERNATIONAL_KIND_INFO[value].label }));

const formSchema = operationFieldsSchema.extend({
  ticker: z.string().trim().min(1, "Informe o código ou o nome").max(60, "Use no máximo 60 caracteres"),
});

type FormValues = z.infer<typeof formSchema>;

interface AssetFormProps {
  /** O mês do calendário: a reserva de emergência começa a render nele. */
  month: MonthKey;
  /** O patrimônio de hoje, para mostrar o que a compra muda nele. */
  wealth: WealthSnapshot;
  onClose: () => void;
}

/** Um ativo novo entra com a primeira compra. Um código já cadastrado ganha mais uma. */
export function AssetForm({ month, wealth, onClose }: AssetFormProps) {
  const [category, setCategory] = useState<Category>("stock");

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div>
        <p className="eyebrow mb-1.5">Tipo de ativo</p>
        <AssetTypePicker aria-label="Tipo de ativo" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      </div>
      {category === RESERVE ? (
        <InvestmentForm month={month} onClose={onClose} />
      ) : (
        <AssetFields assetClass={category} wealth={wealth} onClose={onClose} />
      )}
    </div>
  );
}

interface AssetFieldsProps {
  assetClass: AssetClass;
  wealth: WealthSnapshot;
  onClose: () => void;
}

function AssetFields({ assetClass, wealth, onClose }: AssetFieldsProps) {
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
  const typed = useWatch({ control });

  // O que a compra muda no patrimônio: só com quantidade e preço válidos.
  const amounts = readOperationAmounts({ quantity: typed.quantity ?? "", price: typed.price ?? "" });
  const total = amounts ? round2(amounts.quantity * amounts.price) : 0;
  const netWorth = round2(wealth.classes.reduce((sum, item) => sum + item.value, wealth.savings));
  const classValue = wealth.classes.find((item) => item.assetClass === assetClass)?.value ?? 0;
  const preview = assetService.previewWealth(classValue, netWorth, total);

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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-5">
      {/* No celular o total da compra é o número grande do formulário; de `sm` em diante ele está na prévia. */}
      <div className="text-center sm:hidden" aria-live="polite">
        <p className="eyebrow">Total da compra</p>
        <p className="display mt-1 text-[38px] leading-none text-ink">
          <BigMoney value={total} />
        </p>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        {isInternational && (
          <div className="col-span-2">
            <FormField label="Tipo do ativo" htmlFor="asset-kind">
              <Select
                id="asset-kind"
                value={internationalKind}
                options={KIND_OPTIONS}
                onChange={(value) => setInternationalKind(value as InternationalKind)}
              />
            </FormField>
          </div>
        )}
        <div className={isTreasury ? "col-span-2" : undefined}>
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
        </div>
        <OperationFields
          idPrefix="asset"
          priceField={price.field}
          priceRef={price.field.ref}
          dateField={date.field}
          dateRef={date.field.ref}
          quantityField={register("quantity")}
          errors={formState.errors}
        />
      </div>

      {isPricedInDollars({ assetClass, internationalKind }) && (
        <DollarConverter idPrefix="asset" date={typed.date ?? ""} onConvert={price.field.onChange} />
      )}

      <p className="text-[12.5px] text-muted">
        {isTreasury
          ? "O Tesouro não tem cotação automática no app: atualize o preço do título quando quiser, tocando nele."
          : isCrypto
            ? "Cripto não tem cotação automática no app: informe o preço pago por unidade em reais e atualize o preço atual quando quiser, tocando no ativo. Aceita frações, como 0,0025."
            : isInternational
              ? "Ativo do exterior (ação, ETF ou BDR) não tem cotação automática no app: informe o preço por unidade em reais, já convertido, e atualize quando quiser, tocando no ativo."
              : "Registre a compra com a data certa: é a quantidade que você tinha na data-com que define cada provento."}
      </p>

      <PurchasePreview assetClass={assetClass} snapshot={wealth} preview={preview} total={total} />

      {error && (
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}
      <FormActions submitLabel="Adicionar ativo" isSubmitting={formState.isSubmitting} onCancel={onClose} />
    </form>
  );
}
