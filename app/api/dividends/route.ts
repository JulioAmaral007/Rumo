import { NextResponse, type NextRequest } from "next/server";

import { getDividends } from "@/lib/brapi/dividends";
import { openBrapiStore, parseTickers } from "@/lib/brapi/route";
import { shiftMonth, todayDateValue } from "@/lib/month";
import type { DividendsResult } from "@/types/market";

/**
 * Doze meses com o atual: é o que a tela mostra e o que cabe no histórico do plano Startup. No servidor o fuso
 * pode ser outro, o que não muda o começo da janela de forma que importe.
 */
function getStartDate(): string {
  return `${shiftMonth(todayDateValue().slice(0, 7), -11)}-01`;
}

/** `GET /api/dividends?stock=PETR4&fii=MXRF11&etf=BOVA11`. */
export async function GET(request: NextRequest) {
  const store = await openBrapiStore();
  if (!store) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const stock = parseTickers(searchParams.get("stock"));
  const fii = parseTickers(searchParams.get("fii"));
  const etf = parseTickers(searchParams.get("etf"));
  if (!stock || !fii || !etf) return NextResponse.json({ error: "Tickers inválidos" }, { status: 400 });

  const since = getStartDate();
  const result: DividendsResult = { ...(await getDividends({ stock, fii, etf }, since, store)), since };
  return NextResponse.json(result);
}
