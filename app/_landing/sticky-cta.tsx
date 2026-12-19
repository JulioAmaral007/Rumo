"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { START_HREF } from "./landing-ui";

const HERO_CTA_ID = "hero-cta";

/**
 * No celular, uma barra de vidro presa embaixo com a ação principal, como na página de referência. Ela só aparece
 * depois que o botão do topo saiu da tela por cima: antes disso ele mesmo está à vista.
 */
export function StickyCta() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(HERO_CTA_ID);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      inert={!isVisible}
      className={cn(
        "glass fixed inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 transition-[opacity,translate] sm:hidden",
        isVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      )}
    >
      <span className="flex flex-col leading-tight">
        <strong className="text-[14px] text-ink">Grátis para começar</strong>
        <span className="text-[12px] text-muted">sem cartão, sem banco</span>
      </span>
      <Link href={START_HREF} className="flex h-11 items-center rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime">
        Começar grátis
      </Link>
    </div>
  );
}
