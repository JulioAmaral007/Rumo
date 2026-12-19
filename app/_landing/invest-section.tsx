import { cn } from "@/lib/utils";

import { SectionIntro, WRAP } from "./landing-ui";

const INVEST_CARD = "flex flex-col gap-[18px] rounded-[24px] border border-deep-line bg-deep-empty p-7";
const INVEST_INSET = "rounded-[16px] bg-deep-strong/70";

// Ponto de cada limite numa régua de 0 a 2× o limite (o limite no meio), como em "Quanto falta ou sobra em cada limite".
const LIMITS = [
  { name: "Reserva · 1,3 mês", value: "−4,8 meses", position: 18, isInside: false },
  { name: "Internacionais · 8,3%", value: "−1,7 pp", position: 41, isInside: false },
  { name: "Criptoativos · 2,4%", value: "+0,4 pp", position: 60, isInside: false },
  { name: "Ações · 0%", value: "dentro", position: 44, isInside: true },
] as const;

const METHODS = [
  { name: "Bazin", detail: "dividendo ÷ 6%", value: "R$ 76,50", state: "counted" },
  { name: "Gordon", detail: "crescimento de 5%", value: "R$ 68,85", state: "ceiling" },
  { name: "Graham", detail: "fora da conta", value: "R$ 21,48", state: "ignored" },
] as const;

const YEAR_SQUARES = 182;
const COVERED_SQUARES = 1;

/** "Quando sobrar": limites da carteira, viver de renda e preço teto, numa faixa escura. */
export function InvestSection() {
  return (
    <section id="investir" className="scroll-mt-0 bg-deep-strong text-on-deep">
      <div className={`${WRAP} flex flex-col gap-12 py-28`}>
        <SectionIntro
          onDeep
          eyebrow="Quando sobrar"
          title="Investir com limite, sem virar especialista."
          aside="Você define os limites da carteira e o Rumo mostra onde colocar o próximo aporte, quanto falta para viver de renda e se uma ação está cara."
        />
        <div className="grid gap-5 lg:grid-cols-3">
          <LimitsCard />
          <FreedomCard />
          <CeilingCard />
        </div>
        <p className="m-0 text-[13px] text-on-deep-muted">
          O Rumo organiza e calcula com os números que você informa. Não é recomendação de investimento.
        </p>
      </div>
    </section>
  );
}

function LimitsCard() {
  return (
    <div className={INVEST_CARD}>
      <span className="text-[13px] font-semibold text-on-deep-muted">Limites da carteira</span>
      <div className={cn(INVEST_INSET, "flex flex-col gap-1 p-4")}>
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-lime">Próximo aporte</span>
        <strong className="text-[22px] tracking-[-0.02em]">
          R$ 1.020,97 <span className="font-medium text-on-deep-muted">em internacionais</span>
        </strong>
        <span className="text-[13px] text-on-deep-muted">resolve 4 dos 5 alertas sem vender nada</span>
      </div>
      {LIMITS.map((limit) => (
        <div key={limit.name} className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[13px]">
            <span>{limit.name}</span>
            <strong className={limit.isInside ? "text-lime" : "text-on-deep-warn"}>{limit.value}</strong>
          </div>
          <div aria-hidden className="relative h-1.5 rounded-full bg-deep-line">
            <span className="absolute inset-y-0 left-[35%] w-[30%] bg-lime/20" />
            <span className="absolute -top-1 left-1/2 h-3.5 w-0.5 bg-on-deep" />
            <span
              className={cn("absolute -top-[3px] -ml-1.5 h-3 w-3 rounded-full", limit.isInside ? "bg-lime" : "bg-on-deep-warn")}
              style={{ left: `${limit.position}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function FreedomCard() {
  return (
    <div className={INVEST_CARD}>
      <span className="text-[13px] font-semibold text-on-deep-muted">Viver de renda</span>
      <div className="flex items-baseline gap-2">
        <span className="display text-[56px] font-bold leading-none">2,7 dias</span>
        <span className="text-[14px] text-on-deep-muted">do seu ano</span>
      </div>
      <span className="text-[14px] leading-normal text-on-deep-muted">
        é o que seus investimentos já pagam das contas fixas. Cada quadradinho são dois dias.
      </span>
      <div aria-hidden className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-0.5">
        {Array.from({ length: YEAR_SQUARES }, (_, square) => (
          <span
            key={square}
            className={cn(
              "aspect-square rounded-[1.5px]",
              square < COVERED_SQUARES ? "bg-lime" : square === COVERED_SQUARES ? "bg-lime/45" : "bg-deep-line"
            )}
          />
        ))}
      </div>
      <div className={cn(INVEST_INSET, "mt-auto flex items-center gap-3 p-3.5 text-[13px] leading-[1.45] text-on-deep-muted")}>
        <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-lime font-extrabold text-on-lime">1</span>
        Primeiro degrau: a conta de R$ 35/mês, em nov/27.
      </div>
    </div>
  );
}

function CeilingCard() {
  return (
    <div className={INVEST_CARD}>
      <span className="text-[13px] font-semibold text-on-deep-muted">Preço teto</span>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-on-deep-muted">Teto de uma ação de exemplo</span>
          <strong className="display text-[40px] leading-[1.05]">R$ 68,85</strong>
        </div>
        <span className="whitespace-nowrap rounded-full bg-lime px-3 py-1.5 text-[13px] font-bold text-on-lime">50% de margem</span>
      </div>
      <div className="flex flex-col gap-2">
        {METHODS.map((method) => (
          <div
            key={method.name}
            className={cn(
              INVEST_INSET,
              "flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-3 text-[14px]",
              method.state === "ceiling" ? "border-lime" : "border-transparent"
            )}
          >
            <span>
              {method.name} <span className="text-[12px] text-on-deep-muted">{method.detail}</span>
            </span>
            <strong
              className={cn(
                method.state === "ceiling" && "text-lime",
                method.state === "ignored" && "text-on-deep-muted line-through"
              )}
            >
              {method.value}
            </strong>
          </div>
        ))}
      </div>
      <span className="mt-auto text-[13px] leading-[1.45] text-on-deep-muted">
        Bazin, Graham e Gordon com a conta aberta, e um checklist para conferir a empresa antes de comprar.
      </span>
    </div>
  );
}
