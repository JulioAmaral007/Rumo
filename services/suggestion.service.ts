/**
 * As sugestões de compra: a pesquisa mensal (top 5 de ações, FIIs, ETFs e renda fixa) que o dono pede e importa, para
 * estudar. Aqui só se lê e se ordena: o preço teto sai dos números da pesquisa, com as premissas de partida da
 * calculadora. É material de estudo, não recomendação.
 */
import * as suggestionRepository from "@/repositories/suggestion.repository";
import { suggestionFileSchema } from "@/schemas/suggestion.schema";
import type { MonthKey } from "@/types/month";
import type { Asset } from "@/types/asset";
import type { Suggestion, SuggestionBatch, SuggestionKind, Suggestions } from "@/types/suggestion";

import {
  calculatePriceCeiling,
  DEFAULT_ASSUMPTIONS,
  METHODS_BY_ASSET,
  type PriceCeilingResult,
} from "./price-ceiling.service";

/** A ordem dos grupos no card. */
export const SUGGESTION_KIND_ORDER: readonly SuggestionKind[] = ["stock", "fii", "etf", "fixed"];

export interface RankedSuggestion {
  suggestion: Suggestion;
  /** Posição no grupo, a partir de 1. */
  position: number;
  /** Já está na carteira (só ação, FII e ETF). */
  isOwned: boolean;
  /** Só ação e FII têm preço teto; ETF e renda fixa não. */
  ceiling: PriceCeilingResult | null;
}

export interface SuggestionGroup {
  kind: SuggestionKind;
  items: RankedSuggestion[];
}

export interface PickedBatch {
  month: MonthKey;
  batch: SuggestionBatch;
}

/** A pesquisa do mês; sem ela, a mais recente de um mês anterior. Sem nenhuma, `null`. */
export function pickBatch(suggestions: Suggestions, month: MonthKey): PickedBatch | null {
  // "YYYY-MM" se ordena como texto.
  const found = Object.keys(suggestions)
    .filter((key) => key <= month)
    .sort()
    .at(-1);
  return found ? { month: found, batch: suggestions[found] } : null;
}

/** Os códigos que já estão na carteira, para marcar as sugestões que se repetem. */
export function getOwnedTickers(assets: readonly Asset[]): Set<string> {
  return new Set(
    assets.filter((asset) => asset.operations.length > 0).map((asset) => asset.ticker.toUpperCase())
  );
}

const MONTHS_IN_YEAR = 12;

function getCeiling(suggestion: Suggestion): PriceCeilingResult | null {
  if (suggestion.kind !== "stock" && suggestion.kind !== "fii") return null;
  const isFii = suggestion.kind === "fii";
  return calculatePriceCeiling(
    {
      price: suggestion.price,
      dividends: suggestion.dividends,
      minYield: isFii ? DEFAULT_ASSUMPTIONS.fiiAnnualYield : DEFAULT_ASSUMPTIONS.minYield,
      eps: suggestion.eps,
      bvps: suggestion.bvps,
      requiredReturn: DEFAULT_ASSUMPTIONS.requiredReturn,
      growth: DEFAULT_ASSUMPTIONS.growth,
      // A média dos 12 meses é o rendimento mensal da pesquisa (ela não traz o último mês).
      monthlyDividend: isFii && suggestion.dividends !== null ? suggestion.dividends / MONTHS_IN_YEAR : null,
      monthlyYield: DEFAULT_ASSUMPTIONS.fiiMonthlyYield,
      targetPvp: DEFAULT_ASSUMPTIONS.fiiPvp,
    },
    METHODS_BY_ASSET[suggestion.kind]
  );
}

/** A régua do ranking vai de 60% de margem (esquerda) ao teto (direita): mais que isso encosta na ponta. */
export const RANK_SCALE_MARGIN = 0.6;

/** Onde a cotação cai na régua, de 0 (60% ou mais abaixo do teto) a 100 (no teto ou acima). */
export function getRankPosition(margin: number): number {
  return Math.min(Math.max(((RANK_SCALE_MARGIN - margin) / RANK_SCALE_MARGIN) * 100, 0), 100);
}

/** A margem de segurança do menor valor: a leitura conservadora. Sem preço teto, `null`. */
export function getMargin(ranked: Pick<RankedSuggestion, "ceiling">): number | null {
  return ranked.ceiling?.lowest?.margin ?? null;
}

/**
 * Os grupos do card. Ação e FII ficam pela maior margem de segurança (quem não tem preço teto vai para o fim, na
 * ordem do arquivo); ETF e renda fixa seguem a ordem da pesquisa, que não tem conta para ordenar.
 */
export function rankSuggestions(batch: SuggestionBatch, ownedTickers: ReadonlySet<string>): SuggestionGroup[] {
  return SUGGESTION_KIND_ORDER.map((kind) => {
    const items = batch.items
      .filter((suggestion) => suggestion.kind === kind)
      .map((suggestion) => ({
        suggestion,
        isOwned: "ticker" in suggestion && ownedTickers.has(suggestion.ticker),
        ceiling: getCeiling(suggestion),
      }));
    if (kind === "stock" || kind === "fii") {
      // `sort` é estável: quem empata, ou não tem margem, fica na ordem do arquivo.
      items.sort((a, b) => (getMargin(b) ?? -Infinity) - (getMargin(a) ?? -Infinity));
    }
    return { kind, items: items.map((item, index) => ({ ...item, position: index + 1 })) };
  }).filter((group) => group.items.length > 0);
}

/** Lê o texto do arquivo da pesquisa e guarda no mês dele, no lugar da que havia. */
export async function importSuggestions(text: string): Promise<{ error?: string; month?: MonthKey; count?: number }> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { error: "O arquivo não é um JSON válido." };
  }
  const parsed = suggestionFileSchema.safeParse(json);
  if (!parsed.success) return { error: "O arquivo não é uma pesquisa de sugestões do Rumo ou está com dados inválidos." };

  const { month, researchedAt, items } = parsed.data;
  await suggestionRepository.saveBatch(month, { researchedAt, items });
  return { month, count: items.length };
}
