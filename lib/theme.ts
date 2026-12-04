/**
 * Tema da interface: "system" segue o sistema operacional; "light"/"dark"
 * forçam um tema. A escolha fica no localStorage deste navegador (não entra no
 * backup, é preferência de tela) e vira o atributo `data-theme` do <html>.
 */
export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "rumo:theme";
const THEME_EVENT = "rumo:theme-changed";

/**
 * Roda no <head>, antes da primeira pintura, para não piscar o tema errado.
 * Precisa ser autocontido: é injetado como texto.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

export function getThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

export function setThemePreference(preference: ThemePreference): void {
  const root = document.documentElement;
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Sem storage (aba privada, bloqueio): o tema vale só até recarregar.
  }

  const apply = () => {
    if (preference === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", preference);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  // O navegador tira uma foto da tela antes e outra depois, e faz uma dissolver na outra (ver `::view-transition`
  // em globals.css): sombras, gradientes, gráficos e o vidro mudam juntos, sem custo por elemento.
  if (typeof document.startViewTransition === "function") {
    document.startViewTransition(async () => {
      apply();
      // Deixa o React redesenhar (o ícone do botão) antes da foto de "depois".
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });
    return;
  }

  // Sem isso no navegador: por um instante as cores passam a transitar (ver `theme-fade` em globals.css).
  root.classList.add("theme-fade");
  window.setTimeout(() => root.classList.remove("theme-fade"), 650);
  apply();
}

export function onThemePreferenceChange(callback: () => void): () => void {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
