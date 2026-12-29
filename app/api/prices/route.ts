import { NextResponse, type NextRequest } from "next/server";

import { hasSession } from "@/lib/bcb/client";
import { getCryptoQuotes } from "@/lib/crypto/prices";
import { getTreasuryQuotes } from "@/lib/treasury/bonds";
import { parseBondNames, parseCoins } from "@/schemas/prices.schema";
import type { PricesResult, Quote } from "@/types/market";

interface SourceResult {
  quotes: Quote[];
  failed: boolean;
}

async function getTreasury(names: string[]): Promise<SourceResult> {
  if (names.length === 0) return { quotes: [], failed: false };
  try {
    return { quotes: await getTreasuryQuotes(names), failed: false };
  } catch (error) {
    console.error("[prices:treasury]", error);
    return { quotes: [], failed: true };
  }
}

/** O que não veio. Se a fonte falhou, não é culpa do nome: a tela diz outra coisa. */
function getMissing(asked: string[], { quotes, failed }: SourceResult): string[] {
  const found = new Set(quotes.map((quote) => quote.symbol));
  return failed ? [] : asked.filter((symbol) => !found.has(symbol));
}

/** `GET /api/prices?treasury=Tesouro+Selic+2029&crypto=BTC,ETH`: o que a brapi gratuita não cota. */
export async function GET(request: NextRequest) {
  if (!(await hasSession())) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const names = parseBondNames(request.nextUrl.searchParams.getAll("treasury"));
  const coins = parseCoins(request.nextUrl.searchParams.get("crypto"));
  if (!names || !coins || names.length + coins.length === 0) {
    return NextResponse.json({ error: "Ativos inválidos" }, { status: 400 });
  }

  const [treasury, crypto] = await Promise.all([getTreasury(names), getCryptoQuotes(coins)]);
  const result: PricesResult = {
    quotes: [...treasury.quotes, ...crypto.quotes],
    missing: { treasury: getMissing(names, treasury), crypto: getMissing(coins, crypto) },
    failed: { treasury: treasury.failed, crypto: crypto.failed },
  };
  return NextResponse.json(result);
}
