import { ART_THEMES, artFile, renderMonthArt } from "@/app/_landing/month-landscapes";

/**
 * As paisagens dos 12 meses da landing page, geradas uma vez no build. São públicas e não têm dado de ninguém; ficam em
 * `/assets/` porque o `proxy.ts` deixa esse caminho passar sem sessão.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const ART = new Map(
  Array.from({ length: 12 }, (_, monthIndex) => monthIndex).flatMap((monthIndex) =>
    ART_THEMES.map((theme) => [artFile(monthIndex, theme), { monthIndex, theme }] as const)
  )
);

export function generateStaticParams(): { file: string }[] {
  return Array.from(ART.keys(), (file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const art = ART.get((await params).file);
  if (!art) return new Response(null, { status: 404 });
  return new Response(renderMonthArt(art.monthIndex, art.theme), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
  });
}
