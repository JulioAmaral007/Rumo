import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

// Números inventados, os mesmos do design: a landing page nunca mostra dado de conta nenhuma.
const SPLIT = [
  { name: "Fixos", value: "R$ 2.423,35", share: 60, color: "bg-accent", radius: "rounded-l-full rounded-r-[3px]" },
  { name: "Parcelas", value: "R$ 401,72", share: 9.9, color: "bg-parcel", radius: "rounded-[3px]" },
  { name: "Avulsos", value: "R$ 124,90", share: 3.1, color: "bg-single", radius: "rounded-[3px]" },
  { name: "Sobra", value: "R$ 1.090,83", share: 27, color: "bg-lime", radius: "rounded-l-[3px] rounded-r-full" },
] as const;

/** Um pedaço do painel, desenhado com os tokens do app: o card da sobra e, por cima, o "Lançar hoje". */
export function HeroPreview() {
  return (
    <div role="img" aria-label="Prévia do painel do Rumo: sobra prevista de R$ 1.090,83 em dezembro" className="relative pb-28 pl-0 pt-6 sm:pl-8">
      <div
        aria-hidden
        className="absolute inset-y-0 left-6 right-0 rounded-[36px] bg-[radial-gradient(120%_90%_at_80%_10%,color-mix(in_srgb,var(--lime)_45%,var(--bg))_0%,color-mix(in_srgb,var(--lime-soft)_60%,var(--bg))_40%,transparent_75%)] sm:left-16"
      />
      <div aria-hidden className="relative flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 shadow-pop sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Sobra prevista em dezembro</span>
          <span className="whitespace-nowrap rounded-full bg-lime-soft px-2.5 py-1 text-[12px] font-semibold text-good">
            14 de 22 dias
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-[22px] font-semibold text-muted">R$</span>
          <span className="display text-[clamp(48px,7vw,64px)] font-bold leading-none">1.090</span>
          <span className="text-[26px] font-semibold text-muted">,83</span>
        </div>
        <p className="m-0 text-[15px] leading-normal text-muted">
          Você deve receber <strong className="text-ink">R$ 4.040,80</strong> e pagar{" "}
          <strong className="text-ink">R$ 2.949,97</strong> de contas.
        </p>
        <div className="flex h-3.5 gap-0.5">
          {SPLIT.map((slice) => (
            <div key={slice.name} className={cn(slice.color, slice.radius)} style={{ flex: `${slice.share} 1 0px` }} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SPLIT.map((slice) => (
            <div key={slice.name} className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className={cn("h-2 w-2 rounded-[2px]", slice.color)} />
                {slice.name}
              </span>
              <strong className="money text-[14px]">{slice.value}</strong>
            </div>
          ))}
        </div>
        <CoverageChart />
      </div>

      <div
        aria-hidden
        className="absolute bottom-0 left-0 flex w-[min(300px,100%)] flex-col gap-3 rounded-[22px] bg-deep p-5 text-on-deep shadow-pop sm:-left-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-on-deep-muted">Lançar hoje</span>
          <span className="text-[12px] text-on-deep-muted">qua, 16/12</span>
        </div>
        <div className="flex min-h-12 items-center justify-between gap-2.5 rounded-[14px] bg-lime px-4 text-[15px] font-bold text-on-lime">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4" strokeWidth={2.6} />
            Dia normal, 8h
          </span>
          <span>R$ 192,00</span>
        </div>
        <span className="text-[12px] text-on-deep-muted">Um toque e a previsão do mês se atualiza.</span>
      </div>
    </div>
  );
}

/** O mini gráfico do design: o salário acumulado subindo até a linha das contas. */
function CoverageChart() {
  return (
    <div className="rounded-[18px] bg-sunken px-4 pb-2.5 pt-4">
      <div className="mb-1.5 flex justify-between gap-3 text-[12px] text-muted">
        <span>Quanto o salário já cobriu das contas</span>
        <span className="whitespace-nowrap font-semibold text-ink">cobre em 18/12</span>
      </div>
      <svg viewBox="0 0 440 120" width="100%" height="120" preserveAspectRatio="none">
        <line x1="0" y1="44" x2="440" y2="44" stroke="var(--bad)" strokeWidth="1.6" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d="M0 116 L40 110 L80 104 L120 92 L160 86 L200 74 L240 62 L270 56 L270 116 Z" fill="color-mix(in srgb, var(--surplus) 16%, transparent)" />
        <path d="M0 116 L40 110 L80 104 L120 92 L160 86 L200 74 L240 62 L270 56" fill="none" stroke="var(--surplus)" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M270 56 L310 44 L360 30 L440 12" fill="none" stroke="var(--faint)" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-surplus" />Já entrou</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-faint" />Previsto</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-bad" />Contas do mês</span>
      </div>
    </div>
  );
}
