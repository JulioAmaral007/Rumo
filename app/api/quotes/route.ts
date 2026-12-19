import { NextResponse, type NextRequest } from "next/server";

import { getStockQuotes } from "@/lib/brapi/quotes";
import { openBrapiStore, parseTickers } from "@/lib/brapi/route";

/** `GET /api/quotes?symbols=PETR4,VALE3`. Problemas da brapi vêm no corpo, junto do que deu para buscar. */
export async function GET(request: NextRequest) {
  const store = await openBrapiStore();
  if (!store) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const symbols = parseTickers(request.nextUrl.searchParams.get("symbols"));
  if (!symbols || symbols.length === 0) return NextResponse.json({ error: "Tickers inválidos" }, { status: 400 });

  // O uso do dia é lido junto com as cotações, não depois delas; se alguma sair para a brapi, vale o que ela contou.
  const [result] = await Promise.all([getStockQuotes(symbols, store), store.usage()]);
  return NextResponse.json({ ...result, usage: await store.usage() });
}
