import { NextResponse, type NextRequest } from "next/server";

import { getStockQuotes } from "@/lib/brapi/quotes";
import { openBrapiStore, parseTickers } from "@/lib/brapi/route";

/** `GET /api/quotes?symbols=PETR4,VALE3`. Problemas da brapi vêm no corpo, junto do que deu para buscar. */
export async function GET(request: NextRequest) {
  const store = await openBrapiStore();
  if (!store) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const symbols = parseTickers(request.nextUrl.searchParams.get("symbols"));
  if (!symbols || symbols.length === 0) return NextResponse.json({ error: "Tickers inválidos" }, { status: 400 });

  const result = await getStockQuotes(symbols, store);
  return NextResponse.json({ ...result, usage: await store.usage() });
}
