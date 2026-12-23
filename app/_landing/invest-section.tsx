import { cn } from "@/lib/utils";

import { PANEL, PANEL_TITLE, SectionHead, WRAP } from "./landing-ui";

// Exemplo com R$ 12.400 guardados; `at` é a posição na régua (o limite fica no meio).
const LIMITS = [
  { name: "Reserva", detail: "2,1 meses, mínimo 6", at: 17.5, isFloor: true, value: "−3,9 meses", isInside: false },
  { name: "Internacionais", detail: "8%, mínimo 10%", at: 40, isFloor: true, value: "−2 pp", isInside: false },
  { name: "Fundos imobiliários", detail: "17%, máximo 15%", at: 56.7, isFloor: false, value: "+2 pp", isInside: false },
  { name: "Cripto", detail: "1%, máximo 2%", at: 25, isFloor: false, value: "dentro", isInside: true },
] as const;

// Os doze meses a partir de dezembro de 2026, um quadradinho por dia.
const MONTH_LENGTHS = [31, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30];
const PAID_DAYS = 6;

/** A carteira contra os limites e os dias do ano que os investimentos já pagam. */
export function InvestSection() {
  return (
    <section className={WRAP}>
      <SectionHead
        id="investir"
        title="Quando sobrar, invista dentro dos seus limites."
        lead="O Rumo compara sua carteira com um limite para cada tipo, mostra o que saiu do lugar e o que o próximo aporte resolve."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={cn(PANEL, "flex flex-col gap-[22px]")}>
          <div className="flex flex-col gap-1.5">
            <h3 className={PANEL_TITLE}>R$ 1.654 em internacionais resolvem dois limites</h3>
            <span className="text-[15px] text-muted">Sem vender nada. A reserva vem à parte.</span>
          </div>
          <ul className="m-0 mt-auto flex list-none flex-col p-0">
            {LIMITS.map((limit) => (
              <li
                key={limit.name}
                className="grid min-h-[76px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-line max-sm:pb-[22px] max-sm:pt-3.5 sm:grid-cols-[180px_minmax(0,1fr)_104px] sm:gap-5"
              >
                <span className="flex flex-col">
                  <strong className="text-[15px] font-bold">{limit.name}</strong>
                  <span className="text-[14px] text-muted">{limit.detail}</span>
                </span>
                <span aria-hidden className="relative h-2.5 rounded-full bg-track max-sm:col-span-2 max-sm:row-start-2 max-sm:mt-2.5">
                  <span className={cn("absolute top-0 h-full w-1/2 bg-chart-soft", limit.isFloor ? "left-1/2" : "left-0")} />
                  {!limit.isInside && (
                    <span
                      className="absolute top-0 h-full bg-bad"
                      style={{ left: `${Math.min(limit.at, 50)}%`, width: `${Math.abs(limit.at - 50)}%` }}
                    />
                  )}
                  <span className="absolute -top-2 left-1/2 -ml-px h-[26px] w-[3px] bg-ink" />
                  <span
                    className={cn("absolute -top-1 -ml-[9px] h-[18px] w-[18px] rounded-full", limit.isInside ? "bg-good" : "bg-bad")}
                    style={{ left: `${limit.at}%` }}
                  />
                </span>
                <strong className={cn("text-right text-[15px] font-bold", limit.isInside ? "text-good" : "text-bad")}>{limit.value}</strong>
              </li>
            ))}
          </ul>
          <span className="text-[14px] text-muted">
            Exemplo com R$ 12.400 guardados. O traço do meio é o limite, a parte verde é onde o ponto deveria estar.
          </span>
        </div>
        <div className={cn(PANEL, "flex flex-col gap-[22px]")}>
          <div className="flex flex-col gap-1.5">
            <h3 className={PANEL_TITLE}>Os investimentos já pagam {PAID_DAYS} dias do ano</h3>
            <span className="text-[15px] text-muted">São R$ 41 por mês, sacando 4% ao ano, para R$ 2.470 de gastos fixos.</span>
          </div>
          <div
            role="img"
            aria-label={`Um ano em quadradinhos, um por dia. ${PAID_DAYS} dos 365 estão preenchidos.`}
            className="mt-auto flex flex-col gap-[3px] sm:gap-1"
          >
            {MONTH_LENGTHS.map((length, month) => (
              <div key={month} className="grid grid-cols-31 gap-px sm:gap-[3px]">
                {Array.from({ length }, (_, day) => (
                  <span key={day} className={cn("aspect-[2/3] rounded-[2px] sm:rounded-[4px]", month === 0 && day < PAID_DAYS ? "bg-accent" : "bg-track")} />
                ))}
              </div>
            ))}
          </div>
          <span className="text-[14px] text-muted">Cada linha é um mês e cada quadrado é um dia de contas pagas pela renda.</span>
        </div>
      </div>
      <p className="m-0 mt-[18px] text-[14px] text-muted">
        O Rumo organiza e calcula com os números que você informa. Não é recomendação de investimento.
      </p>
    </section>
  );
}
