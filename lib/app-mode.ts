/**
 * "Pessoal" (painel, investimentos, treino) ou "Casa" (só a página da casa). Quem cria a conta escolhe uma vez, no
 * onboarding, e a escolha fica nos metadados do usuário no Supabase. Só decide que páginas aparecem: não protege nada
 * (o próprio usuário pode mudar os metadados dele); quem protege os dados é o RLS de cada conta.
 */
export type AppMode = "personal" | "house";

/** A landing page, de quem ainda não entrou: não é de nenhum modo, e quem tem sessão vai direto à página do modo. */
export const LANDING_PATH = "/";
export const LOGIN_PATH = "/login";
export const SIGN_UP_PATH = "/signup";
export const ONBOARDING_PATH = "/onboarding";

/** As telas de entrada: cobrem a janela inteira e não têm o cabeçalho nem a barra do app. */
export const AUTH_PATHS: readonly string[] = [LOGIN_PATH, SIGN_UP_PATH, ONBOARDING_PATH];

export const HOME_BY_MODE: Record<AppMode, string> = { personal: "/home", house: "/house" };

/** O `onboarding` dos metadados de quem acabou de criar a conta e ainda não escolheu o modo. */
export const ONBOARDING_PENDING = "pending";
export const ONBOARDING_DONE = "done";

const PUBLIC_PATHS: readonly string[] = [LANDING_PATH, LOGIN_PATH, SIGN_UP_PATH];
const PERSONAL_PATHS = ["/home", "/investments", "/workout"];

export interface AccountSetup {
  mode: AppMode;
  needsOnboarding: boolean;
  /** Conta pessoal ligada a uma casa: abre também a página Casa. Não vem do token; o proxy pergunta ao banco. */
  hasLinkedHouse?: boolean;
}

export function parseAppMode(value: unknown): AppMode {
  return value === "house" ? "house" : "personal";
}

/** Lê os metadados do token. Conta antiga, feita no painel do Supabase, não tem nenhum: é pessoal e não passa pelo onboarding. */
export function readAccountSetup(metadata: Record<string, unknown> | undefined): AccountSetup {
  return { mode: parseAppMode(metadata?.mode), needsOnboarding: metadata?.onboarding === ONBOARDING_PENDING };
}

/** Para onde mandar quem pediu `pathname` (`account` é `null` sem sessão); `null` se pode ficar. */
export function getRedirectPath(account: AccountSetup | null, pathname: string): string | null {
  if (!account) return PUBLIC_PATHS.includes(pathname) ? null : LOGIN_PATH;
  // Conta nova não abre nada antes de escolher o modo.
  if (account.needsOnboarding) return pathname === ONBOARDING_PATH ? null : ONBOARDING_PATH;

  const home = HOME_BY_MODE[account.mode];
  if (PUBLIC_PATHS.includes(pathname) || pathname === ONBOARDING_PATH) return home;
  const isOtherMode =
    account.mode === "house"
      ? PERSONAL_PATHS.includes(pathname)
      : pathname === HOME_BY_MODE.house && !account.hasLinkedHouse;
  return isOtherMode ? home : null;
}
