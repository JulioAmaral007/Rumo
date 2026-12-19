import { Check, Play } from "lucide-react";

import { HeroPreview } from "./hero-preview";
import { CtaLink, START_HREF, WRAP } from "./landing-ui";

const HERO_CHECKS = ["Sem conectar o banco", "Funciona no celular", "Modo claro e escuro"] as const;

/** A promessa em uma frase, as duas ações e, ao lado, um pedaço do painel. */
export function LandingHero() {
  return (
    <section className={`${WRAP} pb-24 pt-6 lg:pt-10`}>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-7">
          <span className="flex items-center gap-2 self-start rounded-full border border-line bg-surface py-[7px] pl-2 pr-3.5 text-[13px] font-medium text-muted">
            <span className="rounded-full bg-lime px-[9px] py-[3px] text-[12px] font-bold text-on-lime">Novo</span>
            Para quem ganha por hora, por dia ou por projeto
          </span>
          <h1 className="display m-0 text-balance text-[clamp(44px,6.4vw,68px)] font-bold leading-[1.02] tracking-[-0.045em]">
            Saiba quanto vai sobrar antes do mês acabar.
          </h1>
          <p className="m-0 max-w-[520px] text-[19px] leading-[1.55] text-muted">
            Quando a renda muda todo mês, a planilha não dá conta. O Rumo transforma as horas que você lança em previsão:
            quanto vai entrar, em que dia o dinheiro cobre as contas e o que fazer com o que sobrar.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <CtaLink id="hero-cta" href={START_HREF}>
              Começar grátis
            </CtaLink>
            <a
              href="#simular"
              className="inline-flex h-14 items-center gap-2.5 rounded-full border border-planned bg-surface px-[22px] text-[16px] font-semibold text-ink transition-colors hover:bg-raised"
            >
              <Play className="h-[18px] w-[18px] fill-current" aria-hidden />
              Simular o meu mês
            </a>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-[22px] gap-y-2 p-0 text-[14px] text-muted">
            {HERO_CHECKS.map((check) => (
              <li key={check} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-good" strokeWidth={2.6} aria-hidden />
                {check}
              </li>
            ))}
          </ul>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}
