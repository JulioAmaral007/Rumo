import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

import { SECTION_TITLE, WRAP } from "./landing-ui";

const FAQ = [
  {
    question: "Preciso conectar minha conta do banco?",
    answer: "Não. Você lança as horas e cadastra as contas, e o Rumo calcula a partir disso. Nada de senha de banco.",
  },
  {
    question: "Serve para quem é CLT?",
    answer:
      "Serve, mas ele foi feito para renda que muda de um mês para o outro: autônomos, MEI, freelancers, diaristas e quem recebe por hora ou por plantão.",
  },
  {
    question: "E se eu não trabalhar em algum dia?",
    answer: "Marque \"Não trabalhei\" e a previsão muda na hora.",
  },
  {
    question: "Dá para dividir as contas da casa?",
    answer: "Dá. Você lança as contas e as compras, e a página Casa soma tudo e mostra quanto cada um paga.",
  },
  {
    question: "O Rumo diz em que investir?",
    answer: "Não. Ele compara sua carteira com os limites de cada tipo de investimento e faz as contas. A decisão continua sua.",
  },
  {
    question: "Posso cancelar o Rumo+ quando quiser?",
    answer: "Pode. Você volta para o plano Grátis e não perde seus lançamentos.",
  },
] as const;

export function FaqSection() {
  return (
    <section
      id="duvidas"
      className={cn(WRAP, "mt-16 grid scroll-mt-6 gap-x-16 gap-y-9 sm:mt-20 lg:mt-[84px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]")}
    >
      <h2 className={cn(SECTION_TITLE, "display font-bold")}>Antes de começar.</h2>
      <div className="border-b border-line">
        {FAQ.map((entry) => (
          <details key={entry.question} className="group border-t border-line">
            <summary className="flex min-h-[76px] cursor-pointer list-none items-center justify-between gap-5 py-3 text-[16px] font-semibold tracking-[-0.015em] sm:text-[18px] [&::-webkit-details-marker]:hidden">
              {entry.question}
              <Plus className="h-[22px] w-[22px] flex-none group-open:hidden" strokeWidth={2.2} aria-hidden />
              <Minus className="hidden h-[22px] w-[22px] flex-none group-open:block" strokeWidth={2.2} aria-hidden />
            </summary>
            <p className="m-0 pb-[26px] text-[15px] text-muted sm:pr-[60px] sm:text-[16px]">{entry.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
