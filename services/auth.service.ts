import { isAuthApiError, isAuthRetryableFetchError } from "@supabase/supabase-js";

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
const SIGN_IN_OFFLINE = "Sem conexão. Verifique a internet e tente de novo.";

export async function signIn(credentials: SignInInput): Promise<void> {
  const { error } = await createClient().auth.signInWithPassword(credentials);
  if (error) throw error;
}

export function isWrongCredentialsError(error: unknown): boolean {
  return isAuthApiError(error) && error.code === "invalid_credentials";
}

export function getSignInErrorMessage(error: unknown): string {
  // Status 0: o pedido nem chegou a ter resposta. Os outros status são o servidor com problema.
  if (isAuthRetryableFetchError(error) && error.status === 0) return SIGN_IN_OFFLINE;
  if (!isAuthApiError(error)) return SIGN_IN_FAILED;
  return SIGN_IN_ERRORS[error.code ?? ""] ?? SIGN_IN_FAILED;
}
