import { ArrowRight } from "lucide-react";

import { SectionIntro, WRAP } from "./landing-ui";

/**
 * A dor antes do remédio, como na página de referência (visaomercado.com): cada card começa com a bagunça de sempre
 * (a planilha que quebra, as contas no mesmo dia, a sobra que some) e termina no que o Rumo faz com ela.
 */
export function PainsSection() {
  return (
    <section className="bg-deep text-on-deep">
      <div className={`${WRAP} flex flex-col gap-12 py-24`}>
        <SectionIntro
          onDeep
          eyebrow="Você se reconhece?"
          title="Quem ganha por hora não sabe o salário do mês até o mês acabar."
          aside="App de finanças comum pergunta quanto você ganha. Você não sabe ainda, e o Rumo foi feito para isso."
        />
        <div className="grid gap-5 lg:grid-cols-3">
          <PainCard
            kicker="A renda muda"
            title="Cada mês tem um número de dias e de horas diferente."
            text="Feriado, folga e semana fraca mudam o salário, e você só descobre no fim."
            answer="Previsão do ciclo, dia a dia"
          >
            <SheetMess />
          </PainCard>
          <PainCard
            kicker="As contas não mudam"
            title="Aluguel, luz e parcela vencem no mesmo dia, sempre."
            text="A dúvida não é se dá para pagar, é a partir de quando o dinheiro já cobre tudo."
            answer="O dia em que as contas fecham"
          >
            <DueMess />
          </PainCard>
          <PainCard
            kicker="A sobra some"
            title="Sobrou um pouco, mas para onde vai?"
            text="Sem plano, o que sobra vira gasto do mês seguinte e a reserva nunca sai do lugar."
            answer="Divisão sugerida da sobra"
          >
            <LeakMess />
          </PainCard>
        </div>
      </div>
    </section>
  );
}

interface PainCardProps {
  kicker: string;
  title: string;
  text: string;
  answer: string;
  children: React.ReactNode;
}

function PainCard({ kicker, title, text, answer, children }: PainCardProps) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[24px] border border-deep-line bg-deep-empty p-7">
      <div aria-hidden className="mb-2 rounded-[16px] border border-deep-line bg-deep p-3.5 text-[12px] text-on-deep-muted">
        {children}
      </div>
      <span className="text-[13px] font-semibold text-on-deep-muted">{kicker}</span>
      <strong className="text-[22px] leading-tight tracking-[-0.02em]">{title}</strong>
      <span className="text-[15px] leading-[1.55] text-on-deep-muted">{text}</span>
      <span className="mt-auto flex items-center gap-2 border-t border-deep-line pt-3.5 text-[14px] font-semibold text-lime">
        <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
        {answer}
      </span>
    </div>
  );
}

const SHEET_ROWS = [
  { month: "out", value: "R$ 3.812,40" },
  { month: "nov", value: "R$ 3.104,00" },
  { month: "dez", value: "#REF!" },
  { month: "jan", value: "???" },
] as const;

/** A planilha de sempre: o mês que ainda não fechou não tem número. */
function SheetMess() {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono">
      {SHEET_ROWS.map((row) => (
        <div key={row.month} className="contents">
          <span>{row.month}</span>
          <span className={row.value.startsWith("R$") ? "text-right text-on-deep" : "text-right text-on-deep-warn"}>
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

const DUE_BILLS = ["Aluguel", "Luz", "Internet", "Cartão", "Parcela 3/10"] as const;

/** Tudo vence no mesmo dia. */
function DueMess() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {DUE_BILLS.map((bill) => (
        <span key={bill} className="rounded-full border border-deep-line px-2.5 py-1">
          {bill} · <span className="font-semibold text-on-deep-warn">dia 10</span>
        </span>
      ))}
    </div>
  );
}

const LEAKS = [
  { name: "Sobrou no dia 25", value: "R$ 312,00", isStart: true },
  { name: "Delivery", value: "−R$ 48,90", isStart: false },
  { name: "Corrida", value: "−R$ 27,40", isStart: false },
  { name: "Mais 14 pequenos", value: "−R$ 235,70", isStart: false },
] as const;

/** O extrato em que a sobra vai embora aos poucos. */
function LeakMess() {
  return (
    <div className="flex flex-col gap-1">
      {LEAKS.map((leak) => (
        <div key={leak.name} className="flex justify-between gap-3">
          <span>{leak.name}</span>
          <span className={leak.isStart ? "text-on-deep" : "text-on-deep-warn"}>{leak.value}</span>
        </div>
      ))}
      <div className="mt-1 flex justify-between gap-3 border-t border-deep-line pt-1.5 font-semibold text-on-deep">
        <span>Reserva no mês</span>
        <span>R$ 0,00</span>
      </div>
    </div>
  );
}
