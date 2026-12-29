import { NextResponse, type NextRequest } from "next/server";

import { hasSession } from "@/lib/bcb/client";
import { getInflationReport } from "@/lib/bcb/inflation";
import { todayDateValue } from "@/lib/month";
import { parseYear } from "@/schemas/bcb.schema";

/** `GET /api/inflation?from=2025`: o IPCA de 12 meses (de preferência o previsto) e o de cada mês desde o ano. */
export async function GET(request: NextRequest) {
  if (!(await hasSession())) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const today = todayDateValue();
  const year = parseYear(request.nextUrl.searchParams.get("from"), Number(today.slice(0, 4)));
  if (year === null) return NextResponse.json({ error: "Ano inválido" }, { status: 400 });

  const report = await getInflationReport(year, today);
  const isEmpty = report.annual === null && report.months.length === 0;
  return isEmpty
    ? NextResponse.json({ error: "O Banco Central não respondeu" }, { status: 502 })
    : NextResponse.json(report);
}
