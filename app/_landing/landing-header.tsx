import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

import { LOGIN_HREF, START_HREF, WRAP } from "./landing-ui";

const SECTIONS = [
  { href: "#simular", label: "Como funciona" },
  { href: "#recursos", label: "Recursos" },
  { href: "#casa", label: "Casa" },
  { href: "#investir", label: "Investimentos" },
  { href: "#planos", label: "Planos" },
  { href: "#duvidas", label: "Dúvidas" },
] as const;

/** Marca, as seções da página (do `lg` para cima) e as duas portas de entrada. */
export function LandingHeader() {
  return (
    <header className={`${WRAP} flex items-center justify-between gap-4 py-6`}>
      <Link href="/" aria-label="Rumo, início" className="flex min-h-11 items-center gap-2.5 text-ink">
        <Logo className="h-[30px] w-[30px]" />
        <span className="text-[24px] font-bold leading-none tracking-[-0.03em]">rumo</span>
      </Link>

      <nav aria-label="Seções" className="hidden gap-1 rounded-full border border-line bg-surface p-1 lg:flex">
        {SECTIONS.map((section) => (
          <a
            key={section.href}
            href={section.href}
            className="flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            {section.label}
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link href={LOGIN_HREF} className="flex h-11 items-center px-3 text-[14px] font-semibold text-ink sm:px-4">
          Entrar
        </Link>
        {/* No celular a barra de baixo (`StickyCta`) faz esse papel: aqui não caberia junto com a marca. */}
        <Link
          href={START_HREF}
          className="hidden h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink transition hover:opacity-90 sm:flex"
        >
          Começar grátis
        </Link>
      </div>
    </header>
  );
}
