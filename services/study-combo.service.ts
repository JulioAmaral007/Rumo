/**
 * Combos para estudar: juntam ações, FIIs e ETFs da pesquisa do mês em unidades inteiras que cabem no aporte, e dizem
 * quando a compra passaria de um limite da carteira. É material de estudo, não recomendação. Calculado, nunca guardado.
 */
import { round2 } from "@/lib/utils";
import { ALLOCATION_LIMITS } from "@/services/asset.service";
import { getMargin, type RankedSuggestion, type SuggestionGroup } from "@/services/suggestion.service";
import type { AssetSummary } from "@/types/asset";
import type { PricedSuggestion, SuggestionKind } from "@/types/suggestion";

type ComboKind = Exclude<SuggestionKind, "fixed">;

const TEMPLATES: readonly (readonly ComboKind[])[] = [
  ["stock", "etf"],
  ["fii", "etf"],
  ["stock", "fii"],
  ["stock", "fii", "etf"],
];

const KIND_LIMITS = {
  stock: { total: ALLOCATION_LIMITS.stock, single: ALLOCATION_LIMITS.singleStock, label: "ações" },
  fii: { total: ALLOCATION_LIMITS.fii, single: ALLOCATION_LIMITS.singleFii, label: "FIIs" },
} as const;

export interface ComboLeg {
  kind: ComboKind;
  ticker: string;
  price: number;
  units: number;
  cost: number;
  isOwned: boolean;
}

export interface StudyCombo {
  id: string;
  legs: ComboLeg[];
  total: number;
  leftover: number;
  /** O que a compra faria passar dos limites. */
  warnings: string[];
}

interface Candidate {
  kind: ComboKind;
  suggestion: PricedSuggestion;
  isOwned: boolean;
}

/** Ação e FII só entram abaixo do preço teto; ETF não tem teto e segue a ordem da pesquisa. */
function getCandidates(groups: SuggestionGroup[], kind: ComboKind): Candidate[] {
  const items: RankedSuggestion[] = groups.find((group) => group.kind === kind)?.items ?? [];
  return items.flatMap((item) => {
    const { suggestion, isOwned } = item;
    if (!("ticker" in suggestion) || suggestion.price <= 0) return [];
    if (kind !== "etf" && (getMargin(item) ?? 0) <= 0) return [];
    return [{ kind, suggestion, isOwned }];
  });
}

/** Uma de cada e, depois, mais uma sempre na que recebeu menos, enquanto couber: as partes ficam parecidas. */
function fill(picked: Candidate[], budgetCents: number): ComboLeg[] {
  const legs = picked.map((item) => ({ ...item, cents: Math.round(item.suggestion.price * 100), units: 1 }));
  let left = budgetCents - legs.reduce((sum, leg) => sum + leg.cents, 0);
  for (;;) {
    const next = legs
      .filter((leg) => leg.cents <= left)
      .sort((a, b) => a.cents * a.units - b.cents * b.units)[0];
    if (!next) break;
    next.units += 1;
    left -= next.cents;
  }
  return legs.map(({ kind, suggestion, isOwned, cents, units }) => ({
    kind,
    ticker: suggestion.ticker,
    price: suggestion.price,
    units,
    cost: (cents * units) / 100,
    isOwned,
  }));
}

/** Para cada tipo, a opção da vez (`offset`); se não couber no que resta, a seguinte que caiba. */
function pick(lists: Candidate[][], budgetCents: number, offset: number): Candidate[] | null {
  const picked: Candidate[] = [];
  let left = budgetCents;
  for (const list of lists) {
    const found = list
      .map((_, index) => list[(offset + index) % list.length])
      .find((item) => Math.round(item.suggestion.price * 100) <= left);
    if (!found) return null;
    picked.push(found);
    left -= Math.round(found.suggestion.price * 100);
  }
  return picked;
}

function getWarnings(legs: ComboLeg[], total: number, summary: AssetSummary, savings: number): string[] {
  const positions = summary.groups.flatMap((group) => group.positions);
  const base = summary.value + Math.max(savings, 0) + total;
  return legs.flatMap((leg) => {
    if (leg.kind === "etf") return [];
    const limits = KIND_LIMITS[leg.kind];
    const ofClass = positions.filter((position) => position.asset.assetClass === leg.kind);
    const classValue = ofClass.reduce((sum, position) => sum + position.value, 0) + leg.cost;
    const held = ofClass.find((position) => position.asset.ticker === leg.ticker)?.value ?? 0;
    const warnings: string[] = [];
    if (classValue / base > limits.total) warnings.push(`Passa do teto de ${limits.label} (${limits.total * 100}%).`);
    if ((held + leg.cost) / base > limits.single) {
      warnings.push(`${leg.ticker} passaria de ${limits.single * 100}% do patrimônio.`);
    }
    return warnings;
  });
}

interface StudyComboInput {
  groups: SuggestionGroup[];
  budget: number;
  /** Qual volta de opções: 0 são as primeiras da pesquisa. */
  offset: number;
  summary: AssetSummary;
  savings: number;
}

export function getStudyCombos({ groups, budget, offset, summary, savings }: StudyComboInput): StudyCombo[] {
  const budgetCents = Math.round(budget * 100);
  return TEMPLATES.flatMap((template) => {
    const picked = pick(template.map((kind) => getCandidates(groups, kind)), budgetCents, offset);
    if (!picked) return [];
    const legs = fill(picked, budgetCents);
    const total = round2(legs.reduce((sum, leg) => sum + leg.cost, 0));
    return [
      {
        id: template.join("-"),
        legs,
        total,
        leftover: round2(budget - total),
        warnings: getWarnings(legs, total, summary, savings),
      },
    ];
  });
}

/** Quantas voltas diferentes há: o tamanho da maior lista de candidatos. */
export function countComboRounds(groups: SuggestionGroup[]): number {
  return Math.max(0, ...(["stock", "fii", "etf"] as const).map((kind) => getCandidates(groups, kind).length));
}
