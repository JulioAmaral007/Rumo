"use client";

import { usePathname } from "next/navigation";

import { AppHeader } from "@/components/layout/header";
import { AppDock } from "@/components/layout/mobile-dock";
import { LANDING_PATH } from "@/lib/app-mode";

/**
 * A moldura das páginas do app: cabeçalho, largura máxima e a barra do celular, montados uma vez. A landing page fica
 * de fora: ela tem o próprio cabeçalho e faixas que vão de uma borda à outra da janela.
 */
export function AppFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  if (pathname === LANDING_PATH) return children;

  return (
    <>
      {/*
        Sem moldura atrás dos cards (pedido do dono): os cards ficam direto sobre o fundo. O cabeçalho e as páginas
        param em 1620px e se centram: além disso os cards esticam demais. Quantas colunas cabem é com a grade de cada
        página (`lib/board.ts`).
      */}
      <main className="min-h-screen overflow-x-clip px-3 pb-24 sm:px-[clamp(16px,2vw,48px)] sm:pb-[clamp(16px,3vw,40px)]">
        <div className="mx-auto w-full max-w-[1620px]">
          <AppHeader />
          {children}
        </div>
      </main>
      <AppDock />
    </>
  );
}
