"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

import { PageNav, PageNavWithMonth, pageOf } from "./page-nav";

/** As classes que prendem o menu de páginas ao pé da janela, só no celular. */
const DOCK_CLASS = "fixed inset-x-3 bottom-3 z-30 shadow-pop sm:hidden";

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
