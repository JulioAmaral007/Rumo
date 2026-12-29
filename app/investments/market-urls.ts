/**
 * Os endereços das cotações, dos proventos e do CDI, usados pela página de investimentos e pela exportação: o mesmo pedido aproveita o mesmo cache
 * e não gasta outra consulta à brapi.
 */
import * as assetService from "@/services/asset.service";
import type { Asset } from "@/types/asset";
import type { DividendClass } from "@/types/market";

/** Os códigos de uma classe, sempre na mesma ordem: a URL só muda quando a carteira muda. */
function tickersOf(assets: Asset[], assetClass: DividendClass): string {
  return assets
    .filter((asset) => asset.assetClass === assetClass)
    .map((asset) => asset.ticker)
    .sort()
    .join(",");
}

/** Só o que ainda está na carteira precisa de cotação. */
export function quotesUrl(assets: Asset[]): string | null {
  const held = assets.filter((asset) => assetService.getHolding(asset.operations).quantity > 0);
  const symbols = (["stock", "fii", "etf"] as const).map((item) => tickersOf(held, item)).filter(Boolean);
  return symbols.length > 0 ? `/api/quotes?symbols=${symbols.join(",")}` : null;
}

/** Tesouro e cripto em carteira, que a brapi gratuita não cota. O nome do título é livre: vai um parâmetro para cada. */
export function pricesUrl(assets: Asset[]): string | null {
  const held = assets.filter((asset) => assetService.getHolding(asset.operations).quantity > 0);
  const namesOf = (assetClass: "treasury" | "crypto") =>
    [...new Set(held.filter((asset) => asset.assetClass === assetClass).map((asset) => asset.ticker))].sort();
  const params = new URLSearchParams(namesOf("treasury").map((name) => ["treasury", name]));
  const coins = namesOf("crypto");
  if (coins.length > 0) params.set("crypto", coins.join(","));
  return params.size > 0 ? `/api/prices?${params}` : null;
}

/** O ano da primeira operação e, no mínimo, o passado: o histórico em que uma taxa salva é reconhecida como oficial. */
function firstYear(assets: Asset[], today: string): number {
  const years = assets.flatMap((asset) => asset.operations.map((operation) => Number(operation.date.slice(0, 4))));
  return Math.min(Number(today.slice(0, 4)) - 1, ...years);
}

export function cdiUrl(assets: Asset[], today: string): string {
  return `/api/cdi?from=${firstYear(assets, today)}`;
}

export function inflationUrl(assets: Asset[], today: string): string {
  return `/api/inflation?from=${firstYear(assets, today)}`;
}

/** O vendido também entra: pode ter proventos de quando estava na carteira. */
export function dividendsUrl(assets: Asset[]): string | null {
  const params = (["stock", "fii", "etf"] as const).flatMap((item) => {
    const symbols = tickersOf(assets, item);
    return symbols ? [`${item}=${symbols}`] : [];
  });
  return params.length > 0 ? `/api/dividends?${params.join("&")}` : null;
}
