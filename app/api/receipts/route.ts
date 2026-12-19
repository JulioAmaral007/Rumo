import { NextResponse, type NextRequest } from "next/server";

import { consumeAnalysis, getDailyAnalyses, isAnalysisConfigured } from "@/lib/openai/analysis";
import { readReceiptPhoto } from "@/lib/openai/receipt";
import { createClient } from "@/lib/supabase/server";

/** Ler uma nota longa leva alguns segundos, às vezes dezenas; o padrão da Vercel cortaria antes. */
export const maxDuration = 120;

/** A tela reduz a foto antes de mandar (uns 1 MB); a Vercel recusa corpos acima de 4,5 MB. */
const MAX_PHOTO_BYTES = 4_000_000;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type PhotoType = (typeof PHOTO_TYPES)[number];

const isPhotoType = (type: string): type is PhotoType => PHOTO_TYPES.some((item) => item === type);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * `POST /api/receipts` com a foto da nota (`multipart/form-data`, campo `photo`): a IA lê mercado, data e itens. Usa a
 * mesma chave e o mesmo limite do dia da "Análise com IA" (`consume_ai_request`). Nada é guardado aqui: a pessoa
 * confere a leitura e a tela grava.
 */
export async function POST(request: NextRequest) {
  // A rota confere a sessão ela mesma: sem isso, qualquer um gastaria os créditos da chave.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return fail("Não autenticado", 401);

  if (!isAnalysisConfigured()) return fail("A leitura com IA não está configurada.", 503);

  const form = await request.formData().catch(() => null);
  const photo = form?.get("photo");
  if (!(photo instanceof File) || !isPhotoType(photo.type)) return fail("Mande uma foto em JPG, PNG ou WebP.", 400);
  if (photo.size === 0 || photo.size > MAX_PHOTO_BYTES) return fail("A foto veio grande demais. Tente outra.", 400);

  let used: number | null;
  try {
    used = await consumeAnalysis(supabase);
  } catch (error: unknown) {
    // Sem como contar, nada sai: o limite do dia não pode ser furado.
    console.error("[api:receipts] limite não contado", error);
    return fail("A leitura com IA está indisponível agora.", 503);
  }
  const limit = getDailyAnalyses();
  if (used === null) return fail(`As ${limit} leituras com IA de hoje já foram. Amanhã tem mais.`, 429);

  const image = `data:${photo.type};base64,${Buffer.from(await photo.arrayBuffer()).toString("base64")}`;
  try {
    const reading = await readReceiptPhoto(image, request.signal);
    if (!reading.isReceipt) return fail("A foto não parece de uma nota fiscal.", 422);
    if (reading.items.length === 0) {
      return fail("Não consegui ler os itens. Tente uma foto mais de perto, com a nota esticada e bem iluminada.", 422);
    }
    return NextResponse.json({ reading, used, limit });
  } catch (error: unknown) {
    if (request.signal.aborted) return fail("Leitura cancelada.", 499);
    console.error("[api:receipts]", error instanceof Error ? error.message : "erro desconhecido");
    return fail("A IA não conseguiu ler a nota agora. Tente de novo daqui a pouco.", 502);
  }
}
