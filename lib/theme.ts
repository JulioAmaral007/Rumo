/**
 * Tema da interface: claro ou escuro. Enquanto a pessoa não escolheu, vale o do
 * sistema operacional (só como ponto de partida, não é uma opção). A escolha fica
 * no localStorage deste navegador (não entra no backup, é preferência de tela) e
 * vira o atributo `data-theme` do <html>.
 */
export type ThemePreference = "light" | "dark";

const THEME_STORAGE_KEY = "rumo:theme";
const THEME_EVENT = "rumo:theme-changed";

/**
 * Roda no <head>, antes da primeira pintura, para não piscar o tema errado.
 * Precisa ser autocontido: é injetado como texto.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function getThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Sem storage: cai no tema do sistema.
  }
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** De onde a troca de tema se espalha: o centro do botão que foi tocado, em pixels da janela. */
export interface ThemeOrigin {
  x: number;
  y: number;
}

const THEME_REVEAL_MS = 600;

export function setThemePreference(preference: ThemePreference, origin?: ThemeOrigin): void {
  const root = document.documentElement;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Sem storage (aba privada, bloqueio): o tema vale só até recarregar.
  }

  const apply = () => {
    root.setAttribute("data-theme", preference);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  // O navegador tira uma foto da tela antes e outra depois, e faz uma dissolver na outra (ver `::view-transition`
  // em globals.css): sombras, gradientes, gráficos e o vidro mudam juntos, sem custo por elemento.
  if (typeof document.startViewTransition === "function") {
    // Com um ponto de partida, a foto nova aparece dentro de um círculo que cresce dali (ver `theme-reveal` em
    // globals.css); sem ele, as duas fotos só dissolvem.
    if (origin) root.classList.add("theme-reveal");
    const transition = document.startViewTransition(async () => {
      apply();
      // Deixa o React redesenhar (o ícone do botão) antes da foto de "depois".
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    if (origin) {
      const radius = Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y)
      );
      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${radius}px at ${origin.x}px ${origin.y}px)`],
            },
            {
              duration: THEME_REVEAL_MS,
              // Sai rápido e termina devagar: o círculo cobre a maior parte da tela cedo e o resto é só o acabamento.
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        // Transição pulada (aba em segundo plano, outra troca no meio): nada a animar.
        .catch(() => undefined);
      void transition.finished.finally(() => root.classList.remove("theme-reveal"));
    }
    return;
  }

  // Sem isso no navegador: por um instante as cores passam a transitar (ver `theme-fade` em globals.css).
  root.classList.add("theme-fade");
  window.setTimeout(() => root.classList.remove("theme-fade"), 650);
  apply();
}

export function onThemePreferenceChange(callback: () => void): () => void {
  // Trocado em outra aba: as cores acompanham aqui, não só o nome do tema no menu.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    document.documentElement.setAttribute("data-theme", getThemePreference());
    callback();
  };
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", onStorage);
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", callback);
  };
}
