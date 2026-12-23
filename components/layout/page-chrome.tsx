"use client";

import { createContext, use, useLayoutEffect, useState } from "react";

/**
 * O que a página põe na moldura do app. O cabeçalho e a barra do celular ficam no layout raiz e são montados uma vez:
 * trocar de página não os desenha de novo, só troca a ação de adicionar.
 */
export interface PageChrome {
  /** O que a ação de adicionar cria nesta página ("Novo gasto"): vai na dica do botão do cabeçalho. */
  addLabel: string;
  /** O texto do botão, quando não é "Novo lançamento". */
  buttonLabel?: string;
  /** O texto em telas abaixo de 400px, quando o `buttonLabel` não cabe ao lado da marca. */
  shortLabel?: string;
  onAdd: () => void;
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
 * Registra a ação de adicionar da página enquanto ela está na tela. `chrome` precisa ser estável (`useMemo`, com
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
