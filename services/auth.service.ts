import { isAuthApiError } from "@supabase/supabase-js";

import type { SignInInput } from "@/schemas/auth.schema";
import { createClient } from "@/lib/supabase/client";

/** Os erros do Supabase que dá para explicar a quem está entrando, pelo código. */
const SIGN_IN_ERRORS: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Este e-mail ainda não foi confirmado.",
  email_provider_disabled: "O login por e-mail está desativado no Supabase.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
};

const SIGN_IN_FAILED = "Não foi possível entrar. Tente de novo.";

export async function signIn(credentials: SignInInput): Promise<void> {
  const { error } = await createClient().auth.signInWithPassword(credentials);
  if (error) throw error;
}

export function getSignInErrorMessage(error: unknown): string {
  if (!isAuthApiError(error)) return SIGN_IN_FAILED;
  return SIGN_IN_ERRORS[error.code ?? ""] ?? SIGN_IN_FAILED;
}
