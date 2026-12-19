import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { HOME_BY_MODE, LANDING_PATH, MODE_COOKIE, parseAppMode, redirectForMode } from "@/lib/app-mode";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * O cookie da sessão do Supabase (`sb-<projeto>-auth-token`, às vezes partido em `.0`, `.1`). Só serve para poupar a
 * consulta na landing page de quem nunca entrou: quem decide se a sessão vale é sempre o `getClaims`.
 */
const hasSessionCookie = (request: NextRequest) =>
  request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));

/**
 * Roda antes de cada página: renova a sessão e decide quem entra. Sem sessão, só a landing page, o login e as rotas
 * de autenticação respondem; com sessão, a landing page e o login levam direto à página do modo.
 */
export async function proxy(request: NextRequest) {
  const isLanding = request.nextUrl.pathname === LANDING_PATH;
  // Sem cookie de sessão não há quem mandar para dentro: a landing abre sem perguntar ao Supabase.
  if (isLanding && !hasSessionCookie(request)) return NextResponse.next({ request });

  const { url, key } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Impede que um cache no caminho guarde uma resposta com a sessão de alguém.
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  // `getClaims` confere a assinatura do token; só ler o cookie não bastaria.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/auth/")) return response;

  // A landing page e o login são de quem está fora: quem já entrou vai direto à página do seu modo.
  const isPublic = isLanding || pathname === "/login";
  // "Pessoal" ou "Casa", escolhido no login. Só decide que páginas aparecem: quem protege os dados é o RLS.
  const mode = parseAppMode(request.cookies.get(MODE_COOKIE)?.value);
  let target: string | null = null;
  if (!isSignedIn) target = isPublic ? null : "/login";
  else target = isPublic ? HOME_BY_MODE[mode] : redirectForMode(mode, pathname);
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // O redirecionamento leva junto os cookies que a renovação da sessão tenha trocado.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // `api/` fica de fora: cada rota confere a sessão ela mesma (e renova o cookie), e passar por aqui antes seria
  // conferir o token duas vezes a cada chamada. Sem sessão, a rota responde 401 em vez de um redirecionamento.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/|api/).*)"],
};
