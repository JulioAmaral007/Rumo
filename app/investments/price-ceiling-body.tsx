"use client";

import { useCallback, useMemo, useState } from "react";

import { parseCurrencyInput } from "@/lib/utils";
import {
  calculatePriceCeiling,
  DEFAULT_ASSUMPTIONS,
  getGordonSensitivity,
  METHODS_BY_ASSET,
  parseDecimalInput,
  type PriceCeilingAsset,
  type PriceCeilingInput,
  type PriceCeilingMethodId,
} from "@/services/price-ceiling.service";

import type { CeilingPrefill } from "./ceiling-prefill";
import { PriceCeilingChecklist } from "./price-ceiling-checklist";
import { DecimalField, MoneyField, PercentField } from "./price-ceiling-fields";
import { CeilingHero, MethodCard } from "./price-ceiling-results";

/** Dinheiro digitado em centavos ("240" = R$ 2,40); vazio é `null`, não zero. */
function parseMoney(digits: string): number | null {
  return digits ? parseCurrencyInput(digits) : null;
}

/** O valor para o campo de dinheiro (em centavos digitados); sem valor, vazio. */
function toMoneyDigits(value: number | null | undefined): string {
  return value == null ? "" : String(Math.round(value * 100));
}

/** O valor para um campo decimal, com vírgula. */
function toDecimalText(value: number | null | undefined): string {
  return value == null ? "" : String(value).replace(".", ",");
}

interface PriceCeilingBodyProps {
  asset: PriceCeilingAsset;
  /** Os números de uma sugestão; a calculadora recomeça com eles (a chave do componente é o envio). */
  prefill: CeilingPrefill | null;
}

/**
 * A calculadora em si: o resultado, um cartão por método e o checklist. Os números são digitados (ou vêm de uma
 * sugestão) e ficam só no estado: nada é buscado, guardado nem entra no backup.
 */
export function PriceCeilingBody({ asset, prefill }: PriceCeilingBodyProps) {
  const [price, setPrice] = useState(toMoneyDigits(prefill?.price));
  const [dividends, setDividends] = useState(toMoneyDigits(prefill?.dividends));
  const [minYield, setMinYield] = useState(String(DEFAULT_ASSUMPTIONS.minYield));
  const [eps, setEps] = useState(toDecimalText(prefill?.eps));
  const [bvps, setBvps] = useState(toDecimalText(prefill?.bvps));
  const [requiredReturn, setRequiredReturn] = useState(String(DEFAULT_ASSUMPTIONS.requiredReturn));
  const [growth, setGrowth] = useState(String(DEFAULT_ASSUMPTIONS.growth));
  const [ignored, setIgnored] = useState<readonly PriceCeilingMethodId[]>([]);

  const input = useMemo<PriceCeilingInput>(
    () => ({
      price: parseMoney(price),
      dividends: parseMoney(dividends),
      minYield: parseDecimalInput(minYield),
      eps: parseDecimalInput(eps),
      bvps: parseDecimalInput(bvps),
      requiredReturn: parseDecimalInput(requiredReturn),
      growth: parseDecimalInput(growth),
    }),
    [price, dividends, minYield, eps, bvps, requiredReturn, growth],
  );
  const result = useMemo(
    () => calculatePriceCeiling(input, METHODS_BY_ASSET[asset], ignored),
    [input, asset, ignored],
  );
  const sensitivity = useMemo(() => getGordonSensitivity(input), [input]);
  const toggleIgnored = useCallback((id: PriceCeilingMethodId) => {
    setIgnored((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }, []);

  const isFii = asset === "fii";
  const unit = isFii ? "cota" : "ação";
  const canCompare = result.methods.length > 1;
  const card = (id: PriceCeilingMethodId, fields: React.ReactNode) => {
    const method = result.methods.find((item) => item.id === id);
    if (!method) return null;
    return (
      <MethodCard
        key={id}
        method={method}
        input={input}
        isLowest={result.lowest?.id === id}
        canCompare={canCompare}
        onToggleIgnored={toggleIgnored}
        sensitivity={sensitivity}
      >
        {fields}
      </MethodCard>
    );
  };

  return (
    <>
      <CeilingHero
        result={result}
        price={input.price !== null && input.price > 0 ? input.price : null}
        asset={asset}
        priceField={<MoneyField id="ceiling-price" label={`Cotação hoje da ${unit}`} value={price} onChange={setPrice} />}
      />

      <div className="grid items-stretch gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]">
        {card(
          "bazin",
          <>
            <MoneyField
              id="ceiling-dividends"
              label={isFii ? "Rendimentos 12m" : "Dividendos 12m"}
              value={dividends}
              onChange={setDividends}
            />
            <PercentField id="ceiling-min-yield" label="Yield mínimo" value={minYield} onChange={setMinYield} />
          </>,
        )}
        {!isFii &&
          card(
            "graham",
            <>
              <DecimalField id="ceiling-eps" label="LPA" value={eps} onChange={setEps} prefix="R$" />
              <DecimalField id="ceiling-bvps" label="VPA" value={bvps} onChange={setBvps} prefix="R$" />
            </>,
          )}
        {!isFii &&
          card(
            "gordon",
            <>
              <PercentField id="ceiling-required-return" label="Retorno exigido" value={requiredReturn} onChange={setRequiredReturn} />
              <PercentField id="ceiling-growth" label="Crescimento" value={growth} onChange={setGrowth} />
            </>,
          )}
      </div>

      <PriceCeilingChecklist asset={asset} facts={prefill?.facts ?? NO_FACTS} ticker={prefill?.ticker ?? null} />
    </>
  );
}

const NO_FACTS: CeilingPrefill["facts"] = [];
