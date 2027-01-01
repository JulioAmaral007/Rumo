/**
 * No que investir a fatia "Investir" da sobra do mês (pedido do dono, 2027-01-01). Tudo é calculado, nada é gravado: o app
 * divide o valor entre as classes pelos limites da carteira e pega, em cada uma, o primeiro papel da pesquisa do mês que
 * cabe no dinheiro. É uma sugestão por regras práticas, para estudar antes de comprar, não uma recomendação.
 */
import { round2 } from "@/lib/utils";
import type { Asset, AssetClass } from "@/types/asset";
import type { MonthKey } from "@/types/month";
import type { InvestmentPick, MonthlyInvestment } from "@/types/overview";
import type { PricedSuggestion, Suggestions } from "@/types/suggestion";

import { ALLOCATION_LIMITS, getHolding, isGoldTicker } from "./asset.service";
import { getMargin, pickBatch, rankSuggestions, type RankedSuggestion } from "./suggestion.service";

/** Nenhum papel leva mais que isto do valor do mês; o Tesouro fica com o que sobra dos outros. */
const MAX_PICK_SHARE = 0.4;
/** Abaixo disto não vale uma compra: é também perto do mínimo do Tesouro Direto. */
const MIN_PICK = 30;
/** Os ETFs que investem fora do Brasil: só eles servem para o piso dos internacionais. */
const FOREIGN_ETFS: readonly string[] = ["IVVB11", "SPXI11", "NASD11", "ACWI11", "WRLD11", "EURP11", "XINA11"];

interface Position {
  ticker: string;
  assetClass: AssetClass;
  cost: number;
}

interface MonthlyInvestmentInput {
  month: MonthKey;
  /** Quanto vai para investimentos no mês. */
  amount: number;
  /** O último dia do ciclo do salário ("YYYY-MM-DD"). */
  cycleEnd: string;
  assets: Asset[];
  /** O guardado na reserva: entra no patrimônio, a base dos limites. */
  savings: number;
  suggestions: Suggestions;
}

/**
 * A carteira pelo que custou (o painel não consulta cotação). As compras depois do fechamento são a própria sobra do mês
 * sendo investida: contá-las mudaria a lista a cada compra.
 */
function getPositions(assets: Asset[], cycleEnd: string): Position[] {
  return assets.map(({ ticker, assetClass, operations }) => ({
    ticker: ticker.toUpperCase(),
    assetClass,
    cost: Math.max(0, getHolding(operations.filter(({ type, date }) => type === "sell" || date <= cycleEnd)).cost),
  }));
}

const isPriced = (ranked: RankedSuggestion): ranked is RankedSuggestion & { suggestion: PricedSuggestion } =>
  "ticker" in ranked.suggestion;

/** `null` sem valor para investir ou sem nenhuma pesquisa guardada até o mês. */
export function getMonthlyInvestment(input: MonthlyInvestmentInput): MonthlyInvestment | null {
  const { month, cycleEnd, assets, savings, suggestions } = input;
  const amount = round2(input.amount);
  const found = pickBatch(suggestions, month);
  if (amount < MIN_PICK || !found) return null;

  const positions = getPositions(assets, cycleEnd);
  const costOf = (matches: (position: Position) => boolean) =>
    positions.reduce((total, position) => (matches(position) ? total + position.cost : total), 0);
  // Os limites valem para a carteira já com o aporte.
  const base = costOf(() => true) + savings + amount;
  const groups = new Map(rankSuggestions(found.batch, new Set()).map(({ kind, items }) => [kind, items]));
  const picks: InvestmentPick[] = [];
  let remaining = amount;

  const add = (pick: InvestmentPick) => {
    picks.push(pick);
    remaining = round2(remaining - pick.amount);
  };
  const budgetFor = (room: number) => Math.min(room, amount * MAX_PICK_SHARE, remaining);

  /** O primeiro da lista que não está acima do preço teto e de que dá para comprar ao menos uma unidade. */
  const addPriced = (assetClass: AssetClass, items: RankedSuggestion[], classRoom: number, singleLimit: number) => {
    for (const ranked of items) {
      const margin = getMargin(ranked);
      if (!isPriced(ranked) || (margin !== null && margin < 0)) continue;
      const { ticker, name, price, reason, risks } = ranked.suggestion;
      const singleRoom = singleLimit * base - costOf((position) => position.ticker === ticker);
      const quantity = Math.floor(budgetFor(Math.min(classRoom, singleRoom)) / price);
      const value = round2(quantity * price);
      if (quantity < 1 || value < MIN_PICK) continue;
      add({ assetClass, label: ticker, name, amount: value, quantity, price, margin, reason, risks });
      return;
    }
  };

  const foreign = costOf(
    ({ assetClass, ticker }) => assetClass === "international" || (assetClass === "etf" && !isGoldTicker(ticker))
  );
  const foreignEtfs = (groups.get("etf") ?? []).filter(
    (ranked) => isPriced(ranked) && FOREIGN_ETFS.includes(ranked.suggestion.ticker)
  );
  // O piso primeiro; os tetos depois.
  addPriced("etf", foreignEtfs, ALLOCATION_LIMITS.international * base - foreign, 1);
  const classRoom = (assetClass: "stock" | "fii" | "crypto") =>
    ALLOCATION_LIMITS[assetClass] * base - costOf((position) => position.assetClass === assetClass);
  addPriced("stock", groups.get("stock") ?? [], classRoom("stock"), ALLOCATION_LIMITS.singleStock);
  addPriced("fii", groups.get("fii") ?? [], classRoom("fii"), ALLOCATION_LIMITS.singleFii);

  // A pesquisa não traz cripto: é sempre Bitcoin, só até o teto da classe.
  const crypto = Math.floor(budgetFor(classRoom("crypto")));
  if (crypto >= MIN_PICK) {
    add({
      assetClass: "crypto",
      label: "BTC",
      name: "Bitcoin",
      amount: crypto,
      quantity: null,
      price: null,
      margin: null,
      reason: "Completa a fatia de cripto até o teto de 2% do patrimônio.",
      risks: "Oscila muito mais que ações e pode cair pela metade em poucos meses.",
    });
  }

  const fixed = groups.get("fixed")?.[0]?.suggestion;
  if (fixed?.kind === "fixed" && remaining >= MIN_PICK) {
    add({
      assetClass: "treasury",
      label: fixed.name,
      name: fixed.rate,
      amount: remaining,
      quantity: null,
      price: null,
      margin: null,
      reason: fixed.reason,
      risks: fixed.risks,
    });
  }

  return { amount, picks, leftover: remaining, researchedAt: found.batch.researchedAt, isCurrent: found.month === month };
}
