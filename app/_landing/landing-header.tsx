import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

import { LOGIN_HREF, PILL_LINK, START_HREF, WRAP } from "./landing-ui";

const SECTIONS = [
  { href: "#como", label: "Como funciona" },
  { href: "#casa", label: "Casa" },
  { href: "#investir", label: "Investimentos" },
  { href: "#treino", label: "Treino" },
  { href: "#planos", label: "Planos" },
  { href: "#duvidas", label: "Dúvidas" },
] as const;

/** Marca, as seções da página (numa segunda linha abaixo do `lg`) e as duas portas de entrada. */
export function LandingHeader() {
  return (
    <header className={cn(WRAP, "grid grid-cols-[1fr_auto] items-center gap-4 pb-7 pt-3 lg:grid-cols-[1fr_auto_1fr] lg:pt-5")}>
      <Link href="/" aria-label="Rumo, início" className="flex min-h-11 items-center gap-2.5 justify-self-start text-ink">
        <Logo className="h-[30px] w-[30px]" />
        <span className="text-[21px] font-bold leading-none tracking-[-0.03em]">rumo</span>
      </Link>

      <nav
        aria-label="Seções"
        className="flex gap-1 overflow-x-auto rounded-full bg-surface p-1 [scrollbar-width:none] max-lg:col-span-2 max-lg:row-start-2"
      >
        {SECTIONS.map((section) => (
          <a
            key={section.href}
            href={section.href}
            className="flex h-11 flex-[1_0_auto] items-center justify-center rounded-full px-3 text-[14px] font-medium text-muted transition-colors hover:text-ink lg:px-[18px]"
          >
            {section.label}
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-2 justify-self-end">
        <ThemeToggle />
        <Link href={LOGIN_HREF} className="hidden h-11 items-center px-3.5 text-[14px] font-semibold text-ink sm:flex">
          Entrar
        </Link>
        <Link href={START_HREF} className={cn(PILL_LINK, "h-11 bg-ink px-5 text-[14px] text-on-ink")}>
          Começar grátis
        </Link>
      </div>
    </header>
  );
}
