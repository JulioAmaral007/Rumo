import { Plus } from "lucide-react";

import { Eyebrow, WRAP } from "./landing-ui";

// As respostas começam por "sim" ou "não", como na página de referência: cada pergunta é uma objeção.
const FAQ = [
  {
    question: "Preciso conectar minha conta do banco?",
    answer: "Não. Você lança as horas e cadastra as contas, e o Rumo faz as contas a partir disso. Nada de senha de banco.",
  },
  {
    question: "Serve para quem é CLT?",
    answer:
      "Serve, mas o Rumo brilha quando a renda muda de mês para mês: autônomos, MEI, freelancers, diaristas e quem recebe por hora ou por plantão.",
  },
  {
    question: "E se eu não trabalhar em algum dia?",
    answer:
      "Marque \"Não trabalhei\" e a previsão se ajusta na hora. Feriado nacional já fica fora dos dias úteis; se trabalhar nele, é só lançar as horas, que entram como extra.",
  },
  {
    question: "Funciona no celular?",
    answer: "Sim. O Rumo foi desenhado primeiro para o celular, com modo claro e escuro. No computador, o painel abre inteiro.",
  },
  {
    question: "O Rumo diz em que investir?",
    answer:
      "Não. Ele mostra a sua carteira contra os limites que você mesmo escolheu e faz as contas de preço teto. A decisão continua sua.",
  },
  {
    question: "Posso cancelar o Rumo+ quando quiser?",
    answer: "Pode. Você volta para o plano Grátis e não perde seus lançamentos.",
  },
] as const;

export function FaqSection() {
  return (
    <section id="duvidas" className={`${WRAP} scroll-mt-6 pb-28 pt-12`}>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <div className="flex flex-col gap-3.5">
          <Eyebrow>Dúvidas</Eyebrow>
          <h2 className="display m-0 text-balance text-[clamp(30px,4vw,40px)] font-bold leading-[1.1] tracking-[-0.035em]">
            O que costumam perguntar antes de começar.
          </h2>
        </div>
        <div className="flex flex-col border-t border-planned">
          {FAQ.map((entry, index) => (
            <details key={entry.question} className="group border-b border-planned" open={index === 0}>
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[18px] font-semibold [&::-webkit-details-marker]:hidden">
                {entry.question}
                <span
                  aria-hidden
                  className="grid h-8 w-8 flex-none place-items-center rounded-full border border-line bg-surface transition-transform group-open:rotate-45"
                >
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="m-0 mb-[22px] max-w-[620px] text-[16px] leading-relaxed text-muted">{entry.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
