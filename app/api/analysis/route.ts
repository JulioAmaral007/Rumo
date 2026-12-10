import { NextResponse, type NextRequest } from "next/server";

import { consumeAnalysis, getDailyAnalyses, isAnalysisConfigured, streamAnalysis } from "@/lib/openai/analysis";
import { createClient } from "@/lib/supabase/server";
import { analysisRequestSchema } from "@/schemas/analysis.schema";

/** Pensar e escrever a análise leva alguns minutos; o padrão da Vercel cortaria antes. */
export const maxDuration = 300;

/**
 * `POST /api/analysis` com `{ prompt }`: a análise da carteira, em NDJSON (`AnalysisStreamEvent`). Os cabeçalhos
 * `X-Analyses-Used` e `X-Analyses-Limit` dizem quantas do dia já foram.
 */
export async function POST(request: NextRequest) {
  // A rota confere a sessão ela mesma: sem isso, qualquer um gastaria os créditos da chave.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  if (!isAnalysisConfigured()) return NextResponse.json({ error: "Análise não configurada" }, { status: 503 });

  const parsed = analysisRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });

  let used: number | null;
  try {
    used = await consumeAnalysis(supabase);
  } catch (error: unknown) {
    // Sem como contar, nada sai: o limite do dia não pode ser furado.
    console.error("[api:analysis] limite não contado", error);
    return NextResponse.json({ error: "Análise indisponível" }, { status: 503 });
  }
  const limit = getDailyAnalyses();
  if (used === null) return NextResponse.json({ error: "Limite do dia atingido", limit }, { status: 429 });

  return new Response(streamAnalysis(parsed.data.prompt, request.signal), {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Analyses-Used": String(used),
      "X-Analyses-Limit": String(limit),
    },
  });
}
