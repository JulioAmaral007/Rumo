"use client";

import { createContext, use, useLayoutEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

import type { DockShortcuts } from "./mobile-dock";

/** Uma segunda ação da página, ao lado de "Novo" no cabeçalho (ex.: lançar as horas de hoje). */
export interface QuickAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

/**
 * O que a página põe na moldura do app. O cabeçalho e a barra do celular ficam no layout raiz e são montados uma vez:
 * trocar de página não os desenha de novo, só troca a ação de adicionar e os atalhos.
 */
export interface PageChrome {
  /** O nome da ação de adicionar ("Novo gasto"), para o leitor de tela. */
  addLabel: string;
  onAdd: () => void;
  /** A ação que a pessoa mais repete na página, quando não é a de adicionar. Opcional. */
  quickAction?: QuickAction;
  /** Os atalhos da barra do celular; `null` enquanto os cards para onde eles rolam não existem. */
  shortcuts: DockShortcuts | null;
}

const ChromeContext = createContext<PageChrome | null>(null);
// Separado do valor: a página que registra não redesenha quando o registro muda.
const SetChromeContext = createContext<(update: (current: PageChrome | null) => PageChrome | null) => void>(() => {});

export function PageChromeProvider({ children }: { children: React.ReactNode }) {
  const [chrome, setChrome] = useState<PageChrome | null>(null);
  return (
    <SetChromeContext value={setChrome}>
      <ChromeContext value={chrome}>{children}</ChromeContext>
    </SetChromeContext>
  );
}

export function usePageChromeValue(): PageChrome | null {
  return use(ChromeContext);
}

/**
 * Registra a ação e os atalhos da página enquanto ela está na tela. `chrome` precisa ser estável (`useMemo`, com
 * `onAdd` de `useCallback`), ou o cabeçalho redesenha a cada render da página. Na troca de página, a saída da
 * antiga e a entrada da nova caem no mesmo commit: o botão não pisca.
 */
export function usePageChrome(chrome: PageChrome | null): void {
  const setChrome = use(SetChromeContext);
  useLayoutEffect(() => {
    setChrome(() => chrome);
    // Só limpa se ainda for o desta página: a nova pode já ter registrado o dela.
    return () => setChrome((current) => (current === chrome ? null : current));
  }, [chrome, setChrome]);
}
