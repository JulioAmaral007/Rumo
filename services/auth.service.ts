import { isAuthApiError, isAuthRetryableFetchError, isAuthWeakPasswordError } from "@supabase/supabase-js";

import { ONBOARDING_DONE, ONBOARDING_PENDING, type AppMode } from "@/lib/app-mode";
import { createClient } from "@/lib/supabase/client";
import type { SignInInput, SignUpInput } from "@/schemas/auth.schema";

/** Para onde o link do e-mail de confirmação volta (`app/auth/confirm`). */
const CONFIRM_PATH = "/auth/confirm";

const RATE_LIMITED = "Muitas tentativas. Espere um pouco e tente de novo.";
const ALREADY_REGISTERED = "Este e-mail já tem conta. Entre com a sua senha.";
const WEAK_PASSWORD = "Escolha uma senha mais forte.";
const OFFLINE = "Sem conexão. Verifique a internet e tente de novo.";

/** Os erros do Supabase que dá para explicar a quem está entrando, pelo código. */
const SIGN_IN_ERRORS: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Este e-mail ainda não foi confirmado.",
  email_provider_disabled: "O login por e-mail está desativado no Supabase.",
  over_request_rate_limit: RATE_LIMITED,
};

const SIGN_UP_ERRORS: Record<string, string> = {
  user_already_exists: ALREADY_REGISTERED,
  email_exists: ALREADY_REGISTERED,
  weak_password: WEAK_PASSWORD,
  email_address_invalid: "Este e-mail não é aceito. Use outro.",
  signup_disabled: "A criação de contas está desativada no momento.",
  email_provider_disabled: "A criação de contas está desativada no momento.",
  over_email_send_rate_limit: "Muitos e-mails enviados. Espere um pouco e tente de novo.",
  over_request_rate_limit: RATE_LIMITED,
};

const SIGN_IN_FAILED = "Não foi possível entrar. Tente de novo.";
const SIGN_UP_FAILED = "Não foi possível criar a conta. Tente de novo.";
const ONBOARDING_FAILED = "Não foi possível salvar a escolha. Tente de novo.";

export async function signIn(credentials: SignInInput): Promise<void> {
  const { error } = await createClient().auth.signInWithPassword(credentials);
  if (error) throw error;
}

/**
 * Cria a conta já marcada para passar pelo onboarding. Com a confirmação de e-mail ligada no Supabase não vem sessão:
 * a pessoa precisa abrir o link que recebeu.
 */
export async function signUp({ email, password }: SignUpInput): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await createClient().auth.signUp({
    email,
    password,
    options: {
      data: { onboarding: ONBOARDING_PENDING },
      emailRedirectTo: new URL(CONFIRM_PATH, window.location.origin).toString(),
    },
  });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

export async function completeOnboarding(mode: AppMode): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ data: { mode, onboarding: ONBOARDING_DONE } });
  if (error) throw error;
  // O proxy lê o modo do token, que só muda quando é renovado.
  const { error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) throw refreshError;
}

export function isWrongCredentialsError(error: unknown): boolean {
  return isAuthApiError(error) && error.code === "invalid_credentials";
}

function getErrorMessage(error: unknown, messages: Record<string, string>, fallback: string): string {
  // Status 0: o pedido nem chegou a ter resposta. Os outros status são o servidor com problema.
  if (isAuthRetryableFetchError(error) && error.status === 0) return OFFLINE;
  // A senha fraca tem uma classe própria, fora dos erros comuns da API.
  if (isAuthWeakPasswordError(error)) return WEAK_PASSWORD;
  if (!isAuthApiError(error)) return fallback;
  return messages[error.code ?? ""] ?? fallback;
}

export const getSignInErrorMessage = (error: unknown) => getErrorMessage(error, SIGN_IN_ERRORS, SIGN_IN_FAILED);
export const getSignUpErrorMessage = (error: unknown) => getErrorMessage(error, SIGN_UP_ERRORS, SIGN_UP_FAILED);
export const getOnboardingErrorMessage = (error: unknown) => getErrorMessage(error, {}, ONBOARDING_FAILED);
