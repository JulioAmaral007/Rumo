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

/** A pesquisa traz 12 meses; o rendimento mensal de partida é a média. */
const MONTHS_IN_YEAR = 12;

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
  const [fiiYield, setFiiYield] = useState(String(DEFAULT_ASSUMPTIONS.fiiAnnualYield));
  const [monthlyDividend, setMonthlyDividend] = useState(toDecimalText(prefill?.dividends == null ? null : Math.round((prefill.dividends / MONTHS_IN_YEAR) * 10000) / 10000));
  const [monthlyYield, setMonthlyYield] = useState(String(DEFAULT_ASSUMPTIONS.fiiMonthlyYield).replace(".", ","));
  const [targetPvp, setTargetPvp] = useState(String(DEFAULT_ASSUMPTIONS.fiiPvp).replace(".", ","));
  const [eps, setEps] = useState(toDecimalText(prefill?.eps));
  const [bvps, setBvps] = useState(toDecimalText(prefill?.bvps));
  const [requiredReturn, setRequiredReturn] = useState(String(DEFAULT_ASSUMPTIONS.requiredReturn));
  const [growth, setGrowth] = useState(String(DEFAULT_ASSUMPTIONS.growth));
  const [ignored, setIgnored] = useState<readonly PriceCeilingMethodId[]>([]);

  const input = useMemo<PriceCeilingInput>(
    () => ({
      price: parseMoney(price),
      dividends: parseMoney(dividends),
      minYield: parseDecimalInput(asset === "fii" ? fiiYield : minYield),
      eps: parseDecimalInput(eps),
      bvps: parseDecimalInput(bvps),
      requiredReturn: parseDecimalInput(requiredReturn),
      growth: parseDecimalInput(growth),
      monthlyDividend: parseDecimalInput(monthlyDividend),
      monthlyYield: parseDecimalInput(monthlyYield),
      targetPvp: parseDecimalInput(targetPvp),
    }),
    [asset, price, dividends, minYield, fiiYield, eps, bvps, requiredReturn, growth, monthlyDividend, monthlyYield, targetPvp],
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
        priceField={<MoneyField id="ceiling-price" label={`Cotação hoje da ${unit}`} value={price} onChange={setPrice} />}
      />

      <div className="grid items-stretch gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]">
        {!isFii &&
          card(
            "bazin",
            <>
              <MoneyField id="ceiling-dividends" label="Dividendos 12m" value={dividends} onChange={setDividends} />
              <PercentField id="ceiling-min-yield" label="Yield mínimo" value={minYield} onChange={setMinYield} />
            </>,
          )}
        {isFii &&
          card(
            "dyMonthly",
            <>
              <DecimalField id="ceiling-monthly-dividend" label="Rendimento mensal" value={monthlyDividend} onChange={setMonthlyDividend} prefix="R$" />
              <DecimalField id="ceiling-monthly-yield" label="Yield mensal desejado" value={monthlyYield} onChange={setMonthlyYield} suffix="% a.m." />
            </>,
          )}
        {isFii &&
          card(
            "dyAnnual",
            <>
              <MoneyField id="ceiling-dividends" label="Rendimentos 12m" value={dividends} onChange={setDividends} />
              <PercentField id="ceiling-fii-yield" label="Yield anual desejado" value={fiiYield} onChange={setFiiYield} />
            </>,
          )}
        {isFii &&
          card(
            "pvp",
            <>
              <DecimalField id="ceiling-nav" label="Valor patrimonial (VP)" value={bvps} onChange={setBvps} prefix="R$" />
              <DecimalField id="ceiling-pvp" label="P/VP desejado" value={targetPvp} onChange={setTargetPvp} />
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
