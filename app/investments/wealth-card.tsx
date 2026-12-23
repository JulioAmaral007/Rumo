"use client";

import { BigMoney } from "@/components/ui/big-money";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { formatSigned } from "./asset-format";
import { MiniBars, type MiniBarColumn } from "./mini-bars";

/** Pelo menos tantos meses no gráfico, mesmo para quem começou há pouco: poucas barras soltas parecem vazias. */
const MIN_MONTHS = 6;

/** Os degraus da meta, os mesmos marcos da barra de progresso. */
const GOAL_STEPS = [0.25, 0.5, 0.75, 1] as const;

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

function LegendRow({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-2">
        <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} aria-hidden />
        {label}
      </dt>
      <dd className="money pl-[18px] font-semibold text-ink">{formatCurrencyBRL(value)}</dd>
    </div>
  );
}

/**
 * Quanto se juntou ao longo dos meses, dentro do card "Viver de renda": os ativos pelo que custaram e a reserva
 * estimada. O app não guarda cotação do passado, então isto mostra o dinheiro que entrou, não quanto ele valia.
 */
export function WealthSection({ history, target = null }: { history: WealthPoint[]; target?: number | null }) {
  const last = history.at(-1);
  const firstIndex = history.findIndex((point) => point.total > 0);
  const shown = firstIndex === -1 ? [] : history.slice(Math.min(firstIndex, history.length - MIN_MONTHS));
  const first = shown[0];

  // Com uma meta, as barras sobem até o próximo degrau dela (25, 50, 75 ou 100%) que alcance o maior total: a linha
  // tracejada no topo é esse degrau. Sem isso, um patrimônio pequeno contra a meta inteira viraria só um traço.
  const highest = Math.max(...shown.map((point) => point.total), 0);
  const stepShare = target && target > 0 ? (GOAL_STEPS.find((step) => step * target >= highest) ?? 1) : null;
  const scaleMax = stepShare !== null && target ? stepShare * target : undefined;

  const columns: MiniBarColumn[] = shown.map((point) => ({
    key: point.month,
    label: monthName(point.month).slice(0, 3),
    description: `${monthShortLabel(point.month)}: ativos ${formatCurrencyBRL(point.assetsAtCost)}, reserva ${formatCurrencyBRL(point.reserve)}`,
    segments: [
      { value: point.assetsAtCost, className: "bg-slice-1" },
      { value: point.reserve, className: "bg-slice-rest" },
    ],
  }));

  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="eyebrow">{target ? "Evolução até a meta" : "Evolução"}</h3>

      {last && first ? (
        <>
          <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-1", target && "hidden")}>
            <div className="flex flex-col gap-1">
              <p className="text-[12.5px] text-muted">Juntado até {monthName(last.month)}</p>
              <p className="display text-[clamp(23px,2.1vw,28px)] leading-none tracking-[-0.035em] text-ink">
                <BigMoney value={last.total} />
              </p>
            </div>
            {last.month !== first.month && (
              <p className="money text-[12.5px] text-muted">
                {formatSigned(round2(last.total - first.total))} desde {monthName(first.month)}
              </p>
            )}
          </div>

          <MiniBars
            key={last.month}
            title="Mês a mês"
            columns={columns}
            selectedIndex={columns.length - 1}
            height={target ? 72 : 36}
            scaleMax={scaleMax}
            markers={scaleMax !== undefined ? [scaleMax] : []}
            readout={(index) => {
              const point = index === null ? null : shown[index];
              return point ? `${monthShortLabel(point.month)}: ${formatCurrencyBRL(point.total)}` : null;
            }}
          />

          <dl className="grid grid-cols-2 gap-3 text-[12px] text-muted">
            <LegendRow dot="bg-slice-1" label="Ativos (custo)" value={last.assetsAtCost} />
            <LegendRow dot="bg-slice-rest" label="Reserva (CDI)" value={last.reserve} />
          </dl>
          {stepShare !== null && target && (
            <p className="text-[12px] text-muted">
              A linha tracejada no topo é {percentFormat.format(stepShare * 100)}% da meta (
              <span className="money">{formatCurrencyBRL(stepShare * target)}</span>
              ): as barras sobem até o próximo degrau que o patrimônio alcança.
            </p>
          )}
          <p className="text-[12px] leading-snug text-muted">
            Ativos pelo preço pago, não pela cotação; reserva estimada pelo CDI.
          </p>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[12.5px] text-muted">Nada juntado nos meses até aqui.</p>
        </div>
      )}
    </div>
  );
}
