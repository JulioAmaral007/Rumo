import Link from "next/link";

import { Logo } from "@/components/layout/logo";

import { CtaLink, LOGIN_HREF, START_HREF, WRAP } from "./landing-ui";

/** O convite final, repetindo a ação do topo, e o rodapé com o aviso de que nada aqui é recomendação. */
export function LandingFooter() {
  return (
    <>
      <section className={`${WRAP} pb-14`}>
        <div className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[36px] bg-deep px-7 py-14 text-on-deep sm:px-14 sm:py-[72px]">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-deep)_22%,transparent)_1px,transparent_1.6px)] bg-[length:18px_18px] [mask-image:radial-gradient(circle_at_100%_0,black,transparent_60%)]"
          />
          <div className="relative flex max-w-[620px] flex-col gap-3.5">
            <h2 className="display m-0 text-[clamp(34px,4.6vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">
              Comece pelo dia de hoje.
            </h2>
            <p className="m-0 text-[18px] leading-[1.55] text-on-deep-muted">
              Cadastre suas contas fixas, lance o primeiro dia e veja a previsão do mês aparecer.
            </p>
          </div>
          <CtaLink href={START_HREF} className="relative h-[60px] px-[30px] text-[17px]">
            Criar conta grátis
          </CtaLink>
        </div>
      </section>

      <footer className={`${WRAP} flex flex-col gap-4 pb-28 pt-6 text-[14px] text-muted sm:pb-10`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="flex items-center gap-2.5 text-ink">
            <Logo className="h-[22px] w-[22px]" />
            <strong className="text-[17px] tracking-[-0.02em]">rumo</strong>
            <span className="text-muted">© 2026</span>
          </span>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href={LOGIN_HREF} className="flex min-h-8 items-center text-muted hover:text-ink">
              Já tenho conta
            </Link>
            <a href="#duvidas" className="flex min-h-8 items-center text-muted hover:text-ink">
              Dúvidas
            </a>
          </nav>
        </div>
        <p className="m-0 max-w-[760px] text-[13px] leading-normal text-faint">
          As previsões são estimativas feitas com os números que você informa. O conteúdo é informativo e não é
          recomendação de investimento.
        </p>
      </footer>
    </>
  );
}
