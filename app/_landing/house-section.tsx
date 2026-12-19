import { Check, ScanLine } from "lucide-react";

import { cn } from "@/lib/utils";

import { CARD, Eyebrow, SECTION_TITLE, WRAP } from "./landing-ui";

const HOUSE_POINTS = [
  "Metade para cada um, já descontado o que entra na casa",
  "As compras do cartão de cada um, conferidas na fatura",
  "Comida da semana contra o limite que vocês escolheram",
  "A foto da nota fiscal lida por IA, com os itens e os preços que mudaram",
] as const;

// Nomes e números inventados. A primeira pessoa é rosa e a segunda verde, como na página da casa.
const PEOPLE = [
  { name: "Ana", color: "bg-partner", isPaid: true },
  { name: "Bruno", color: "bg-lime", isPaid: false },
] as const;

const HOUSE_LINES = [
  { name: "Contas fixas", value: "R$ 1.980,00" },
  { name: "Cartão da casa", value: "R$ 1.244,60" },
  { name: "Caixinhas", value: "R$ 200,00" },
  { name: "Entradas", value: "−R$ 600,00" },
] as const;

const RECEIPT_ITEMS = [
  { name: "Arroz 5 kg", value: "R$ 27,90" },
  { name: "Café 500 g", value: "R$ 18,49" },
  { name: "Banana kg", value: "R$ 6,98" },
] as const;

/** O modo Casa: uma conta à parte para quem mora junto, com a divisão do mês e a leitura da nota fiscal. */
export function HouseSection() {
  return (
    <section id="casa" className={`${WRAP} scroll-mt-6 pb-28`}>
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3.5">
            <Eyebrow>Modo Casa</Eyebrow>
            <h2 className={SECTION_TITLE}>E as contas da casa, divididas no meio.</h2>
          </div>
          <p className="m-0 max-w-[520px] text-[17px] leading-[1.55] text-muted">
            Quem mora junto entra numa conta só da casa, separada das finanças de cada um. O Rumo soma o mês e diz quanto
            cada pessoa paga.
          </p>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {HOUSE_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-[15px] leading-[1.45]">
                <Check className="mt-0.5 h-[18px] w-[18px] flex-none text-good" strokeWidth={2.6} aria-hidden />
                {point}
              </li>
            ))}
          </ul>
          <p className="m-0 text-[13px] text-faint">A leitura pode errar em nota amassada: você confere os itens antes de salvar.</p>
        </div>

        <div role="img" aria-label="Prévia da página da casa: cada pessoa paga R$ 1.412,30 em dezembro" className="relative pb-36 sm:pr-10">
          <div aria-hidden className={cn(CARD, "flex flex-col gap-4 shadow-pop")}>
            <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Casa · dezembro</span>
            <div className="flex flex-col gap-1">
              <span className="text-[14px] text-muted">Cada um paga</span>
              <strong className="display text-[44px] font-bold leading-none">R$ 1.412,30</strong>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {PEOPLE.map((person) => (
                <div key={person.name} className="flex items-center gap-2.5 rounded-[14px] bg-sunken px-3.5 py-3">
                  <span className={cn("h-3 w-3 flex-none rounded-full", person.color)} />
                  <span className="text-[14px] font-semibold">{person.name}</span>
                  <span className={cn("ml-auto text-[12px] font-semibold", person.isPaid ? "text-good" : "text-faint")}>
                    {person.isPaid ? "pagou" : "falta"}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-col text-[14px]">
              {HOUSE_LINES.map((line) => (
                <div key={line.name} className="flex justify-between gap-3 border-b border-line py-2">
                  <span className="text-muted">{line.name}</span>
                  <span className="money">{line.value}</span>
                </div>
              ))}
              <div className="flex justify-between gap-3 pt-2 font-semibold">
                <span>Total da casa</span>
                <span className="money">R$ 2.824,60</span>
              </div>
            </div>
          </div>

          <div
            aria-hidden
            className="absolute bottom-0 right-0 flex w-[min(280px,100%)] flex-col gap-2.5 rounded-[22px] bg-deep p-5 text-on-deep shadow-pop"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.08em] text-on-deep-muted">
                <ScanLine className="h-4 w-4" />
                Nota lida
              </span>
              <span className="text-[12px] text-on-deep-muted">23 itens</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <strong className="text-[15px]">Mercado do bairro</strong>
              <strong className="money text-[15px]">R$ 287,40</strong>
            </div>
            <div className="flex flex-col gap-1 border-t border-deep-line pt-2 text-[12px] text-on-deep-muted">
              {RECEIPT_ITEMS.map((item) => (
                <div key={item.name} className="flex justify-between gap-3">
                  <span>{item.name}</span>
                  <span>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
