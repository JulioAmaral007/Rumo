import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Roda antes de cada página: renova a sessão e decide quem entra. Sem sessão, só o login e as rotas de
 * autenticação respondem; com sessão, o login leva direto ao painel.
 */
export async function proxy(request: NextRequest) {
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

  const isLogin = pathname === "/login";
  if (isSignedIn !== isLogin) return response;

  const redirect = NextResponse.redirect(new URL(isSignedIn ? "/" : "/login", request.url));
  // O redirecionamento leva junto os cookies que a renovação da sessão tenha trocado.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/).*)"],
};
