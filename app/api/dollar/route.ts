import { NextResponse, type NextRequest } from "next/server";

import { hasSession } from "@/lib/bcb/client";
import { getDollarRate } from "@/lib/bcb/dollar";
import { todayDateValue } from "@/lib/month";
import { parseDollarDate } from "@/schemas/bcb.schema";

const UNAVAILABLE = { error: "O Banco Central não respondeu" };

/** `GET /api/dollar?date=2026-12-28`: o dólar oficial do dia, ou do último dia útil antes dele. */
export async function GET(request: NextRequest) {
  if (!(await hasSession())) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const date = parseDollarDate(request.nextUrl.searchParams.get("date"), todayDateValue());
  if (date === null) return NextResponse.json({ error: "Data inválida" }, { status: 400 });

  try {
    const dollar = await getDollarRate(date);
    return dollar ? NextResponse.json(dollar) : NextResponse.json(UNAVAILABLE, { status: 502 });
  } catch (error) {
    console.error("[api:dollar]", error);
    return NextResponse.json(UNAVAILABLE, { status: 502 });
  }
}
