import { NextResponse, type NextRequest } from "next/server";

import { getExchangeDividends } from "@/lib/b3/dividends";
import { getDividends } from "@/lib/brapi/dividends";
import { openBrapiStore, parseTickers } from "@/lib/brapi/route";
import { getDividendStartDate } from "@/services/brapi-schedule.service";
import type { DividendsResult } from "@/types/market";

/** `GET /api/dividends?stock=PETR4&fii=MXRF11&etf=BOVA11`: da B3 e, só para o ticker que ela nunca respondeu, da brapi. */
export async function GET(request: NextRequest) {
  const store = await openBrapiStore();
  if (!store) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const stock = parseTickers(searchParams.get("stock"));
  const fii = parseTickers(searchParams.get("fii"));
  const etf = parseTickers(searchParams.get("etf"));
  if (!stock || !fii || !etf) return NextResponse.json({ error: "Tickers inválidos" }, { status: 400 });

  const exchange = await getExchangeDividends({ stock, fii, etf }, store);
  // Fixo dentro de cada janela (dias 5 e 26): a URL, e com ela o cache, não muda na virada do mês.
  const since = getDividendStartDate(Date.now());
  const fallback = await getDividends(exchange.unanswered, since, store);
  const result: DividendsResult = {
    events: [...exchange.events, ...fallback.events],
    problems: [...exchange.problems, ...fallback.problems],
  };
  return NextResponse.json(result);
}
