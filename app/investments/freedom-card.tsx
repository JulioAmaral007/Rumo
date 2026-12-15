"use client";

import { Palmtree } from "lucide-react";
import Link from "next/link";
import { memo, useMemo, useState } from "react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import {
  DEFAULT_REAL_RETURN,
  DEFAULT_WITHDRAWAL_RATE,
  MAX_YEARS_TO_GOAL,
  REAL_RETURNS,
  WITHDRAWAL_RATES,
  getFinancialFreedom,
  getFreedomLevels,
  getTimeToGoal,
  type FreedomLevel,
  type RealReturn,
  type TimeToGoal,
  type WithdrawalRate,
} from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

import { formatShareExact } from "./asset-format";
import { PanelHeader } from "./panel-header";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

const RATE_OPTIONS = WITHDRAWAL_RATES.map((rate) => ({ value: rate, label: `${percentFormat.format(rate * 100)}%` }));

/** O que cada taxa significa, em uma frase: a escolha é de prudência, não de gosto. */
const RATE_TEXT: Record<WithdrawalRate, string> = {
  0.04: "Tirar 4% ao ano é a regra clássica e a mais prudente.",
  0.05: "5% pede menos patrimônio, mas depende do juro real alto se manter.",
  0.06: "6% é o cenário otimista: só funciona se o juro real ficar alto por muitos anos.",
};

const RETURN_OPTIONS = REAL_RETURNS.map((value) => ({ value, label: `${percentFormat.format(value * 100)}%` }));

const RETURN_TEXT: Record<RealReturn, string> = {
  0.03: "3% ao ano acima da inflação: um cenário conservador.",
  0.05: "5% ao ano acima da inflação: um meio-termo.",
  0.07: "7% ao ano acima da inflação: pede juro real alto por muitos anos.",
};

/** O que cada nível de gasto cobre, em uma frase. */
const LEVEL_TEXT: Record<FreedomLevel, (singleAverage: number) => string> = {
  fixed: () => "Só o que se repete todo mês: o mínimo para viver.",
  installments: () => "Os fixos mais as parcelas de hoje (elas acabam, então a meta cai depois).",
  usual: (singleAverage) =>
    `Fixos, parcelas e o gasto médio com avulsos nos últimos 6 meses (${formatCurrencyBRL(singleAverage)} por mês).`,
};

function formatDuration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "ano" : "anos"}`);
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? "mês" : "meses"}`);
  return parts.join(" e ");
}

function TimeText({ time, contribution, month }: { time: TimeToGoal; contribution: number; month: MonthKey }) {
  if (time.kind === "reached") return null;
  if (time.kind === "no-input") return <>Registre compras de ativos para estimar em quanto tempo a meta chega.</>;

  const how = contribution > 0 ? (
    <>
      Aportando <strong className="money font-semibold text-ink">{formatCurrencyBRL(contribution)}</strong> por mês (sua
      média nos ativos)
    </>
  ) : (
    <>Sem novos aportes, só com o rendimento do que você já tem</>
  );
  if (time.kind === "too-long") {
    return (
      <>
        {how}, a meta fica a mais de {MAX_YEARS_TO_GOAL} anos. Aportar mais ou gastar menos encurta o caminho.
      </>
    );
  }
  const arrival = shiftMonth(month, time.months);
  return (
    <>
      {how}, a meta chega em cerca de{" "}
      <strong className="font-semibold text-ink">{formatDuration(time.months)}</strong>, por volta de{" "}
      {monthName(arrival)} de {arrival.slice(0, 4)}.
    </>
  );
}

/** Os marcos da barra, para ler o caminho andado sem precisar de eixo. */
const MILESTONES = [0.25, 0.5, 0.75] as const;

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  /** O gasto médio com avulsos nos últimos 6 meses. */
  singleAverage: number;
  netWorth: number;
  /** Quanto se compra de ativos por mês, em média (o ritmo de aporte). */
  monthlyContribution: number;
  className?: string;
}

/**
 * "Viver de renda": quanto precisa estar investido para os gastos fixos serem pagos só pelo rendimento, quanto disso
 * já existe e o que fazer a seguir. Só conta: nada é buscado nem guardado (a taxa volta à padrão ao recarregar).
 */
export const FreedomCard = memo(function FreedomCard({
  month,
  fixedMonthly,
  installmentMonthly,
  singleAverage,
  netWorth,
  monthlyContribution,
  className,
}: FreedomCardProps) {
  const [rate, setRate] = useState<WithdrawalRate>(DEFAULT_WITHDRAWAL_RATE);
  const [realReturn, setRealReturn] = useState<RealReturn>(DEFAULT_REAL_RETURN);
  const [chosenLevel, setChosenLevel] = useState<FreedomLevel>("fixed");
  const levels = useMemo(
    () => getFreedomLevels({ fixedMonthly, installmentMonthly, singleAverage }),
    [fixedMonthly, installmentMonthly, singleAverage]
  );
  // O nível escolhido pode deixar de existir (a parcela acabou): volta ao primeiro.
  const level = levels.find((option) => option.level === chosenLevel) ?? levels[0];
  const freedom = useMemo(
    () => getFinancialFreedom({ monthly: level.monthly, netWorth, rate }),
    [level.monthly, netWorth, rate]
  );
  const time = useMemo(
    () =>
      freedom ? getTimeToGoal({ netWorth, target: freedom.target, monthlyContribution, realReturn }) : null,
    [freedom, netWorth, monthlyContribution, realReturn]
  );
  const levelOptions = useMemo(() => levels.map(({ level: value, label }) => ({ value, label })), [levels]);

  return (
    <Card id="viver-de-renda" className={cn("flex flex-col gap-5 sm:p-7", className)}>
      <PanelHeader title="Viver de renda" icon={Palmtree} aside={`gastos de ${monthName(month)}`} />

      {freedom ? (
        <>
          {levels.length > 1 && (
            <div className="flex flex-col gap-2">
              <SegmentedControl
                options={levelOptions}
                value={level.level}
                onChange={setChosenLevel}
                aria-label="Quais gastos a meta cobre"
              />
              <p className="text-[12.5px] leading-snug text-muted">{LEVEL_TEXT[level.level](singleAverage)}</p>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] text-muted">Para esses gastos saírem só do rendimento, você precisa de</p>
            <p className="display text-[clamp(30px,3vw,38px)] leading-none tracking-[-0.035em] text-ink">
              <BigMoney value={freedom.target} />
            </p>
            <p className="text-[13px] text-muted">
              A conta: <span className="money">{formatCurrencyBRL(level.monthly)}</span> por mês × 12 meses ÷{" "}
              {percentFormat.format(freedom.rate * 100)}%.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[14px] text-muted">
                Você já tem <strong className="money font-semibold text-ink">{formatCurrencyBRL(freedom.netWorth)}</strong>
              </p>
              <p className="display text-[24px] leading-none tracking-[-0.03em] text-ink">
                {formatShareExact(freedom.share)}
              </p>
            </div>
            <div
              className="relative h-3 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label="Patrimônio de hoje contra a meta"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(Math.min(freedom.share, 1) * 100)}
            >
              <span
                className="block h-full rounded-full bg-lime motion-size"
                // Um começo pequeno ainda aparece na barra.
                style={{ width: `${freedom.netWorth > 0 ? Math.max(Math.min(freedom.share, 1) * 100, 1.5) : 0}%` }}
              />
              {MILESTONES.map((mark) => (
                <span
                  key={mark}
                  aria-hidden
                  className="absolute inset-y-0 w-0.5 bg-surface"
                  style={{ left: `${mark * 100}%` }}
                />
              ))}
            </div>
            <p className="text-[13px] text-muted">
              {freedom.missing > 0 ? (
                <>
                  Faltam <strong className="money font-semibold text-ink">{formatCurrencyBRL(freedom.missing)}</strong>.
                  Hoje esse dinheiro já rende{" "}
                  <strong className="money font-semibold text-ink">{formatCurrencyBRL(freedom.passiveMonthly)}</strong>{" "}
                  por mês.
                </>
              ) : (
                "Meta alcançada: o patrimônio já paga os gastos fixos."
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <SegmentedControl
              options={RATE_OPTIONS}
              value={rate}
              onChange={setRate}
              aria-label="Quanto do patrimônio se pode tirar por ano"
            />
            <p className="text-[12.5px] leading-snug text-muted">{RATE_TEXT[rate]}</p>
          </div>

          {time && time.kind !== "reached" && (
            <div className="flex flex-col gap-2.5">
              <h3 className="eyebrow">Em quanto tempo</h3>
              <p className="text-[13.5px] leading-snug text-muted">
                <TimeText time={time} contribution={monthlyContribution} month={month} />
              </p>
              <SegmentedControl
                options={RETURN_OPTIONS}
                value={realReturn}
                onChange={setRealReturn}
                aria-label="Retorno real esperado por ano"
              />
              <p className="text-[12.5px] leading-snug text-muted">{RETURN_TEXT[realReturn]}</p>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Sem gastos fixos em {monthName(month)} não há o que cobrir. Cadastre-os no{" "}
            <Link href="/" className="font-semibold text-ink underline underline-offset-2">
              painel
            </Link>{" "}
            para ver quanto é preciso ter investido.
          </p>
        </div>
      )}

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        Uma simulação, não uma recomendação. Conta o patrimônio de hoje. O prazo supõe aporte e retorno constantes, em
        reais de hoje, e não inclui imposto sobre vendas nem folga para imprevistos.
      </p>
    </Card>
  );
});
