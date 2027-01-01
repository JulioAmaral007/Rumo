import { NextResponse, type NextRequest } from "next/server";

import { LOGIN_PATH, ONBOARDING_PATH } from "@/lib/app-mode";
import { createClient } from "@/lib/supabase/server";

/** A volta do link de confirmação de e-mail: troca o código pela sessão e segue para o onboarding. */
export async function GET(request: NextRequest) {
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.url));

  // Sem código, o Supabase recusou o link (vencido ou já usado).
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return redirectTo(`${LOGIN_PATH}?notice=link-expired`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    // O código só vem depois de o e-mail ser confirmado: a troca falha quando o link é aberto em outro navegador,
    // e aí basta entrar com a senha.
    console.error("auth/confirm", error.code);
    return redirectTo(`${LOGIN_PATH}?notice=confirmed`);
  }
  return redirectTo(ONBOARDING_PATH);
}
