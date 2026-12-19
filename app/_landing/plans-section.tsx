import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { Eyebrow, SECTION_TITLE, START_HREF, WRAP } from "./landing-ui";

const PLANS = [
  {
    name: "Grátis",
    tag: null,
    price: "R$ 0",
    period: "para sempre",
    text: "Tudo para organizar o mês de quem ganha por hora.",
    cta: "Criar conta grátis",
    isFeatured: false,
    items: [
      "Lançamento do dia e cronômetro",
      "Previsão do salário do ciclo",
      "Contas, parcelas e avulsos",
      "Ganhos por dia no calendário",
      "Reserva de emergência",
    ],
  },
  {
    name: "Rumo+",
    tag: "Mais completo",
    price: "R$ 14,90",
    period: "por mês",
    text: "Para quem já tem sobra e quer fazer o dinheiro trabalhar.",
    cta: "Testar 14 dias grátis",
    isFeatured: true,
    items: [
      "Tudo do plano Grátis",
      "Os próximos 12 meses e o que fazer com a sobra",
      "Carteira com limites e próximo aporte",
      "Viver de renda, conta por conta",
      "Para estudar e preço teto com checklist",
    ],
  },
] as const;

/** Dois planos, o completo no card escuro. */
export function PlansSection() {
  return (
    <section id="planos" className={`${WRAP} flex scroll-mt-6 flex-col gap-12 pb-24 pt-28`}>
      <div className="flex flex-col items-center gap-3.5 text-center">
        <Eyebrow>Planos</Eyebrow>
        <h2 className={cn(SECTION_TITLE, "max-w-[640px]")}>Comece pelo mês. Depois, cuide do que sobra.</h2>
        <p className="m-0 max-w-[520px] text-[17px] leading-[1.55] text-muted">
          Sem cartão para começar. Troque de plano quando quiser, sem perder nenhum lançamento.
        </p>
      </div>
      <div className="mx-auto grid w-full max-w-[920px] gap-5 md:grid-cols-2">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "flex flex-col gap-[22px] rounded-[28px] border p-8",
              plan.isFeatured ? "border-deep bg-deep text-on-deep" : "border-line bg-surface text-ink"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <strong className="text-[22px] tracking-[-0.02em]">{plan.name}</strong>
              {plan.tag && (
                <span className="rounded-full bg-lime px-3 py-[5px] text-[12px] font-bold text-on-lime">{plan.tag}</span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="display text-[52px] font-bold leading-none">{plan.price}</span>
              <span className={cn("text-[15px]", plan.isFeatured ? "text-on-deep-muted" : "text-muted")}>{plan.period}</span>
            </div>
            <span className={cn("text-[15px] leading-normal", plan.isFeatured ? "text-on-deep-muted" : "text-muted")}>
              {plan.text}
            </span>
            <Link
              href={START_HREF}
              className={cn(
                "flex h-[52px] items-center justify-center rounded-full text-[15px] font-bold transition hover:brightness-95",
                plan.isFeatured ? "bg-lime text-on-lime" : "border-[1.5px] border-ink bg-surface text-ink"
              )}
            >
              {plan.cta}
            </Link>
            <ul
              className={cn(
                "m-0 flex list-none flex-col gap-3 border-t p-0 pt-[22px]",
                plan.isFeatured ? "border-deep-line" : "border-line"
              )}
            >
              {plan.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[15px] leading-[1.4]">
                  <Check
                    className={cn("mt-px h-[18px] w-[18px] flex-none", plan.isFeatured ? "text-lime" : "text-good")}
                    strokeWidth={2.6}
                    aria-hidden
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
