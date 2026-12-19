import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { parsedReceiptSchema } from "@/schemas/house.schema";
import {
  decodeReceiptBytes,
  followRedirect,
  isVerificationPage,
  parseReceiptHtml,
  parseReceiptUrl,
} from "@/services/receipt-parser.service";

const bodySchema = z.object({ url: z.string().max(2000) });
const FETCH_TIMEOUT_MS = 10_000;
/** O QR code passa por dois redirecionamentos até a nota; mais do que isso é outra coisa. */
const MAX_REDIRECTS = 3;
/** Uma nota tem dezenas de KB; passar muito disso não é uma nota. */
const MAX_PAGE_BYTES = 1_000_000;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** O site pede a verificação de segurança: só a pessoa, no navegador, passa por ela. */
const needsVerification = () =>
  NextResponse.json(
    { error: "A Fazenda pediu uma verificação de segurança antes de mostrar essa nota.", code: "verification" },
    { status: 409 }
  );

const FAZENDA_DOWN = "Não deu para falar com a Fazenda. Tente de novo daqui a pouco.";

/**
 * `POST /api/receipts` com `{ url }`: o QR code da NFC-e ou o endereço da página dos itens. Busca a página na Fazenda
 * de SC e devolve os itens. Só roda no servidor porque o site não aceita pedidos do navegador (CORS). Só busca o site
 * da Fazenda: o endereço é conferido antes e cada redirecionamento também, antes de ser seguido.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return fail("Não autenticado", 401);

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  const link = body.success ? parseReceiptUrl(body.data.url) : null;
  if (!link) return fail("Esse link não é de uma nota fiscal de Santa Catarina.", 400);

  const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  let current = link.url;
  let page: ArrayBuffer | null = null;
  try {
    for (let hop = 0; page === null; hop += 1) {
      // `manual`: o redirecionamento só é seguido depois de conferido (`followRedirect`).
      const response = await fetch(current.href, {
        cache: "no-store",
        redirect: "manual",
        signal,
        headers: { Accept: "text/html" },
      });
      if (response.status >= 300 && response.status < 400) {
        await response.body?.cancel();
        const next = hop < MAX_REDIRECTS ? followRedirect(response.headers.get("location"), current) : null;
        if (!next) return fail(FAZENDA_DOWN, 502);
        if (isVerificationPage(next)) return needsVerification();
        current = next;
        continue;
      }
      if (!response.ok) return fail("A Fazenda não respondeu. Tente de novo daqui a pouco.", 502);
      const length = Number(response.headers.get("content-length"));
      if (length > MAX_PAGE_BYTES) {
        await response.body?.cancel();
        return fail("A página da nota veio maior do que o esperado.", 502);
      }
      page = await response.arrayBuffer();
    }
  } catch (error) {
    console.error("[api:receipts] fetch", error instanceof Error ? error.name : "unknown");
    return fail(FAZENDA_DOWN, 502);
  }
  if (!page || page.byteLength > MAX_PAGE_BYTES) return fail("A página da nota veio maior do que o esperado.", 502);

  const html = decodeReceiptBytes(page);
  const receipt = parseReceiptHtml(html);
  // A verificação só é procurada quando a nota não foi lida: um script de captcha na página dos itens não atrapalha.
  if (!receipt && isVerificationPage(current, html)) return needsVerification();
  if (!receipt) return fail("Não consegui ler os itens dessa nota. Ela pode ter expirado ou o site mudou.", 422);
  // O que veio do site passa pelo mesmo schema que a tela e o banco usam: um campo fora do esperado para aqui.
  const checked = parsedReceiptSchema.safeParse(receipt);
  if (!checked.success) {
    console.error("[api:receipts] schema", checked.error.issues[0]?.path.join("."));
    return fail("A nota veio num formato que o app não esperava. Os itens não foram lidos.", 422);
  }

  return NextResponse.json({ receipt: checked.data });
}
