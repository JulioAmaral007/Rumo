import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { PROJECTED_MONTHS } from "./landing-data";
import { HERO_TITLE, LEAD, PILL_LINK, START_HREF, WRAP } from "./landing-ui";
import { MonthExplorer } from "./month-explorer";
import { getMonthLandscape } from "./month-landscapes";

const LANDSCAPES = PROJECTED_MONTHS.map(getMonthLandscape);

/** A promessa e, logo abaixo, o mês como um mapa, com os números de quem chegou, e a galeria dos 12 meses. */
export function HeroSection() {
  return (
    <section aria-label="Início" className={cn(WRAP, "pt-1 sm:pt-9")}>
      <h1 className={cn(HERO_TITLE, "display font-bold")}>Saiba quanto vai sobrar antes do mês acabar.</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <p className={cn(LEAD, "max-w-[620px]")}>
          O Rumo é para quem ganha por hora, por dia ou por projeto. Ele transforma o seu mês em
          um mapa: quanto você já andou, quando as contas ficam pagas e quanto sobra na chegada.
        </p>
        <div className="flex flex-col gap-2.5 max-sm:w-full">
          <Link href={START_HREF} className={cn(PILL_LINK, "h-16 bg-ink px-8 text-[17px] text-on-ink")}>
            Começar grátis
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
          </Link>
          <span className="text-center text-[14px] text-muted">Sem conectar o banco</span>
        </div>
      </div>
      <MonthExplorer landscapes={LANDSCAPES} />
    </section>
  );
}
