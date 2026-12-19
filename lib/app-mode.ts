/**
 * "Pessoal" (painel, investimentos, treino) ou "Casa" (só a página da casa), escolhido no login. É preferência de tela,
 * num cookie para o proxy ler: não protege nada, quem protege os dados é o RLS de cada conta.
 */
export type AppMode = "personal" | "house";

export const MODE_COOKIE = "rumo-mode";

/** A landing page, de quem ainda não entrou: não é de nenhum modo, e quem tem sessão vai direto à página do modo. */
export const LANDING_PATH = "/";

export const HOME_BY_MODE: Record<AppMode, string> = { personal: "/home", house: "/house" };

const PERSONAL_PATHS = ["/home", "/investments", "/workout"];
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function parseAppMode(value: string | undefined): AppMode {
  return value === "house" ? "house" : "personal";
}

/** Para onde mandar quem abriu uma página do outro modo; `null` se pode ficar. */
export function redirectForMode(mode: AppMode, pathname: string): string | null {
  const isWrong = mode === "house" ? PERSONAL_PATHS.includes(pathname) : pathname === HOME_BY_MODE.house;
  return isWrong ? HOME_BY_MODE[mode] : null;
}

export function rememberAppMode(mode: AppMode): void {
  document.cookie = `${MODE_COOKIE}=${mode}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
}
