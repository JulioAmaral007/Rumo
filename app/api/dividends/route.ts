import { NextResponse, type NextRequest } from "next/server";

import { getDividends } from "@/lib/brapi/dividends";
import { openBrapiStore, parseTickers } from "@/lib/brapi/route";
import { getDividendStartDate } from "@/services/brapi-schedule.service";
import type { DividendsResult } from "@/types/market";

/** `GET /api/dividends?stock=PETR4&fii=MXRF11&etf=BOVA11`. */
export async function GET(request: NextRequest) {
  const store = await openBrapiStore();
  if (!store) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const stock = parseTickers(searchParams.get("stock"));
  const fii = parseTickers(searchParams.get("fii"));
  const etf = parseTickers(searchParams.get("etf"));
  if (!stock || !fii || !etf) return NextResponse.json({ error: "Tickers inválidos" }, { status: 400 });

  // Fixo dentro de cada janela (dias 5 e 26): a URL, e com ela o cache, não muda na virada do mês.
  const since = getDividendStartDate(Date.now());
  const result: DividendsResult = { ...(await getDividends({ stock, fii, etf }, since, store)), since };
  return NextResponse.json(result);
}
