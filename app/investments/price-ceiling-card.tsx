"use client";

import { Calculator } from "lucide-react";
import { memo, useMemo, useState, type ReactNode } from "react";

import { FormField } from "@/components/forms/form-field";
import { Card } from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn, parseCurrencyInput } from "@/lib/utils";
import {
  calculatePriceCeiling,
  DEFAULT_ASSUMPTIONS,
  METHODS_BY_ASSET,
  parseDecimalInput,
  type PriceCeilingAsset,
} from "@/services/price-ceiling.service";

import { PanelHeader } from "./panel-header";
import { PriceCeilingChecklist } from "./price-ceiling-checklist";
import { PriceCeilingResults } from "./price-ceiling-results";

/** Os percentuais já vêm com valores de partida (os do exemplo da brapi: Bazin usava 6%); o resto a pessoa digita. */
const DEFAULT_MIN_YIELD = String(DEFAULT_ASSUMPTIONS.minYield);
const DEFAULT_REQUIRED_RETURN = String(DEFAULT_ASSUMPTIONS.requiredReturn);
const DEFAULT_GROWTH = String(DEFAULT_ASSUMPTIONS.growth);

const ASSET_OPTIONS = [
  { value: "stock", label: "Ação" },
  { value: "fii", label: "FII" },
] as const;

/** Dinheiro digitado em centavos ("240" = R$ 2,40); vazio é `null`, não zero. */
function parseMoney(digits: string): number | null {
  return digits ? parseCurrencyInput(digits) : null;
}

/** Número com vírgula (aceita sinal): percentuais e os valores por ação que podem ser negativos, como o LPA. */
function DecimalField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        prefix={prefix}
        placeholder={prefix ? "0,00" : undefined}
        onChange={(event) => onChange(event.target.value)}
        trailing={suffix ? <span className="text-sm text-faint">{suffix}</span> : undefined}
      />
    </FormField>
  );
}

function PercentField(props: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <DecimalField {...props} suffix="% a.a." />;
}

function MoneyField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <CurrencyInput id={id} autoComplete="off" value={value} onValueChange={onChange} />
    </FormField>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden>
        <p className="text-[14px] font-semibold text-ink">{title}</p>
        {hint && <p className="text-[12.5px] text-muted">{hint}</p>}
      </div>
      <div className="grid gap-3 @md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/**
 * Calculadora de preço teto (Bazin) e preço justo (Graham e Gordon), a da brapi. Os números são digitados aqui:
 * nada é buscado, guardado nem entra no backup, e fechar a página limpa tudo.
 */
export const PriceCeilingCard = memo(function PriceCeilingCard({ className }: { className?: string }) {
  const [asset, setAsset] = useState<PriceCeilingAsset>("stock");
  const [price, setPrice] = useState("");
  const [dividends, setDividends] = useState("");
  const [minYield, setMinYield] = useState(DEFAULT_MIN_YIELD);
  const [eps, setEps] = useState("");
  const [bvps, setBvps] = useState("");
  const [requiredReturn, setRequiredReturn] = useState(DEFAULT_REQUIRED_RETURN);
  const [growth, setGrowth] = useState(DEFAULT_GROWTH);

  const priceValue = parseMoney(price);
  const result = useMemo(
    () =>
      calculatePriceCeiling({
        price: priceValue,
        dividends: parseMoney(dividends),
        minYield: parseDecimalInput(minYield),
        eps: parseDecimalInput(eps),
        bvps: parseDecimalInput(bvps),
        requiredReturn: parseDecimalInput(requiredReturn),
        growth: parseDecimalInput(growth),
      }, METHODS_BY_ASSET[asset]),
    [asset, priceValue, dividends, minYield, eps, bvps, requiredReturn, growth]
  );
  const isFii = asset === "fii";
  const unit = isFii ? "cota" : "ação";

  return (
    <Card id="preco-teto" className={cn("@container flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Preço teto" icon={Calculator} aside={isFii ? "Bazin" : "Bazin, Graham e Gordon"} />
      <div className="flex">
        <SegmentedControl options={ASSET_OPTIONS} value={asset} onChange={setAsset} aria-label="Tipo de papel" />
      </div>

      <div className="grid gap-7 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:gap-10">
        <div className="flex flex-col gap-4">
          <Group title="Cotação" hint={`O preço atual da ${unit}, para a margem de segurança.`}>
            <MoneyField id="ceiling-price" label={`Preço atual da ${unit}`} value={price} onChange={setPrice} />
          </Group>
          <Group
            title={isFii ? "Bazin" : "Bazin e Gordon"}
            hint={
              isFii
                ? "Some os rendimentos por cota dos últimos 12 meses (os 12 pagamentos)."
                : "Dividendos e JCP por ação, brutos, dos últimos 12 meses."
            }
          >
            <MoneyField
              id="ceiling-dividends"
              label={isFii ? "Rendimentos por cota" : "Dividendos por ação"}
              value={dividends}
              onChange={setDividends}
            />
            <PercentField id="ceiling-min-yield" label="Dividend yield mínimo" value={minYield} onChange={setMinYield} />
          </Group>
          {!isFii && (
            <>
              <Group title="Graham" hint="Lucro líquido e patrimônio líquido, divididos pelo número de ações.">
                <DecimalField id="ceiling-eps" label="LPA (lucro por ação)" value={eps} onChange={setEps} prefix="R$" />
                <DecimalField
                  id="ceiling-bvps"
                  label="VPA (valor patrimonial)"
                  value={bvps}
                  onChange={setBvps}
                  prefix="R$"
                />
              </Group>
              <Group title="Gordon" hint="Use um crescimento prudente, perto da inflação.">
                <PercentField
                  id="ceiling-required-return"
                  label="Retorno exigido"
                  value={requiredReturn}
                  onChange={setRequiredReturn}
                />
                <PercentField
                  id="ceiling-growth"
                  label="Crescimento dos dividendos"
                  value={growth}
                  onChange={setGrowth}
                />
              </Group>
            </>
          )}
        </div>

        <PriceCeilingResults result={result} hasPrice={priceValue !== null && priceValue > 0} asset={asset} />
      </div>

      <PriceCeilingChecklist asset={asset} />

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        {isFii
          ? "Uma simulação com os números que você digita, não uma recomendação: nada é buscado nem guardado. Em FII vale só o Bazin: Graham pede lucro por ação e Gordon, dividendos que crescem de forma estável, e um fundo não tem nenhum dos dois. Olhe também o P/VP, a vacância e a qualidade dos imóveis ou recebíveis, e tire do cálculo rendimentos extraordinários, como a venda de um imóvel."
          : "Uma simulação com os números que você digita, não uma recomendação: nada é buscado nem guardado. Use mais de um método e confira dívida, setor e se o lucro e os dividendos se repetem. Empresas de crescimento, cíclicas e bancos distorcem os três; dividendos extraordinários inflam Bazin e Gordon."}
      </p>
    </Card>
  );
});
