"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

import { PageNav, PageNavWithMonth, pageOf } from "./page-nav";

/**
 * As classes que prendem o menu de páginas ao pé da janela, só no celular: uma pílula estreita e centrada (17.5rem, ou
 * a janela menos 1rem de cada lado), em vidro translúcido. O fundo é o `--dock-bg` e vem
 * daqui, porque uma classe de utilitário vence a de `globals.css`; o resto do vidro é da `.glass-dock`.
 */
const DOCK_CLASS =
  "glass-dock fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto w-[min(17.5rem,calc(100%-2rem))] border-transparent bg-[color:var(--dock-bg)] sm:hidden";

/**
 * A barra do celular, no layout raiz: as mesmas páginas do menu do cabeçalho (Painel, Investimentos, Treino), no
 * alcance do polegar. A ação de adicionar fica no botão "Novo" do cabeçalho. Do `sm` para cima ela some e o menu do
 * cabeçalho assume.
 */
export function AppDock() {
  const pathname = usePathname();
  const current = pageOf(pathname);
  // O login e o que não é página do menu não têm barra.
  if (current === null) return null;

  return (
    <Suspense fallback={<PageNav isDock current={current} className={DOCK_CLASS} />}>
      <PageNavWithMonth isDock current={current} className={DOCK_CLASS} />
    </Suspense>
  );
}
