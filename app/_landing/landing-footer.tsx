import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

import { HERO_TITLE, LEAD, LOGIN_HREF, PILL_LINK, START_HREF, WRAP } from "./landing-ui";

const FOOTER_LINK = "inline-flex min-h-11 items-center text-muted hover:text-ink";

/** O convite final, repetindo a ação do topo, e o rodapé com o aviso de que os números são de exemplo. */
export function LandingFooter() {
  return (
    <div className={cn(WRAP, "pb-7 sm:pb-10")}>
      <section className="mt-24 lg:mt-36">
        <h2 className={cn(HERO_TITLE, "display font-bold")}>Comece pelo dia de hoje.</h2>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className={cn(LEAD, "max-w-[560px]")}>Cadastre suas contas, lance o primeiro dia e veja a previsão do mês aparecer.</p>
          <Link href={START_HREF} className={cn(PILL_LINK, "h-16 bg-ink px-8 text-[17px] text-on-ink max-sm:w-full")}>
            Criar conta grátis
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
          </Link>
        </div>
      </section>
      <footer className="mt-[88px] flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-5 text-[14px] text-muted">
        <span className="flex items-center gap-2.5 text-ink">
          <Logo className="h-[30px] w-[30px]" />
          <span className="text-[21px] font-bold leading-none tracking-[-0.03em]">rumo</span>
        </span>
        <span>As pessoas e os valores desta página são exemplos.</span>
        <nav aria-label="Rodapé" className="flex gap-5">
          <Link href={LOGIN_HREF} className={FOOTER_LINK}>
            Entrar
          </Link>
          <a href="#duvidas" className={FOOTER_LINK}>
            Dúvidas
          </a>
        </nav>
      </footer>
    </div>
  );
}
