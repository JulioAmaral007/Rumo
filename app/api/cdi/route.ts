import { NextResponse, type NextRequest } from "next/server";

import { getCdiHistory } from "@/lib/bcb/cdi";
import { hasSession } from "@/lib/bcb/client";
import { todayDateValue } from "@/lib/month";
import { parseYear } from "@/schemas/bcb.schema";
import type { CdiHistory } from "@/types/cdi";

/** `GET /api/cdi?from=2025`: o CDI de cada dia útil desde o começo do ano, do Banco Central. */
export async function GET(request: NextRequest) {
  if (!(await hasSession())) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const today = todayDateValue();
  const year = parseYear(request.nextUrl.searchParams.get("from"), Number(today.slice(0, 4)));
  if (year === null) return NextResponse.json({ error: "Ano inválido" }, { status: 400 });

  try {
    const history: CdiHistory = { days: await getCdiHistory(year, today) };
    return NextResponse.json(history);
  } catch (error) {
    console.error("[api:cdi]", error);
    return NextResponse.json({ error: "O Banco Central não respondeu" }, { status: 502 });
  }
}
