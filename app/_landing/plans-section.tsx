import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { PILL_LINK, START_HREF, SectionHead, WRAP } from "./landing-ui";

const PLANS = [
  {
    name: "Grátis",
    price: "R$ 0",
    period: "para sempre",
    text: "Para organizar o mês de quem ganha por hora.",
    cta: "Criar conta grátis",
    isFeatured: false,
    items: [
      "Lançar o dia e usar o cronômetro",
      "Ver quanto vai sobrar no mês",
      "Contas, parcelas e gastos avulsos",
      "Dias trabalhados no calendário",
      "Reserva de emergência",
    ],
  },
  {
    name: "Rumo+",
    price: "R$ 14,90",
    period: "por mês",
    text: "Para quem divide a casa e quer fazer o dinheiro render.",
    cta: "Testar 14 dias grátis",
    isFeatured: true,
    items: [
      "Tudo do plano Grátis",
      "Os próximos 12 meses",
      "Contas da casa divididas por dois",
      "Carteira com limites e resultado por ativo",
      "Fichas de treino, cargas e medidas",
      "Viver de renda, conta por conta",
    ],
  },
] as const;

/** Dois planos, o completo no card escuro. */
export function PlansSection() {
  return (
    <section className={WRAP}>
      <SectionHead id="planos" title="Comece pelo mês. Depois, cuide do que sobra." lead="O plano Grátis já responde quanto vai sobrar." />
      <div className="grid gap-5 lg:grid-cols-2">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "flex min-w-0 flex-col gap-[26px] rounded-[24px] px-[18px] py-[26px] sm:rounded-[28px] sm:p-10",
              plan.isFeatured ? "bg-deep text-on-deep" : "bg-surface"
            )}
          >
            <div className="flex flex-col gap-3">
              <h3 className="m-0 text-[22px] font-bold tracking-[-0.03em]">{plan.name}</h3>
              <div className="flex items-baseline gap-2.5">
                <span className="money whitespace-nowrap text-[46px] font-bold leading-none tracking-[-0.055em] sm:text-[60px]">{plan.price}</span>
                <span className={cn("whitespace-nowrap text-[15px]", plan.isFeatured ? "text-on-deep-muted" : "text-muted")}>{plan.period}</span>
              </div>
              <p className={cn("m-0 text-[16px]", plan.isFeatured ? "text-on-deep-muted" : "text-muted")}>{plan.text}</p>
            </div>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[16px]">
              {plan.items.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-[3px] h-[18px] w-[18px] flex-none" strokeWidth={2.6} aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={START_HREF}
              className={cn(PILL_LINK, "mt-auto h-[60px] text-[16px]", plan.isFeatured ? "bg-on-deep text-on-lime" : "bg-raised text-ink")}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
