"use client";

import { Palmtree, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { memo, useCallback, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import {
  DEFAULT_REAL_RETURN,
  DEFAULT_WITHDRAWAL_RATE,
  REAL_RETURNS,
  WITHDRAWAL_RATES,
  getBiggestBillInsight,
  getCoveredDays,
  getFinancialFreedom,
  getFreedomLadder,
  getFreedomLevels,
  type FreedomBill,
  type FreedomLevel,
  type RealReturn,
  type WithdrawalRate,
} from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { BiggestBillNote, FreedomLadder } from "./freedom-ladder";
import { formatDays, YearGrid } from "./freedom-year";
import { WealthSection } from "./wealth-card";
import { PanelHeader } from "./panel-header";

const percentFormat = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

const RATE_OPTIONS = WITHDRAWAL_RATES.map((rate) => ({
  value: rate,
  label: `${percentFormat.format(rate * 100)}%`,
}));

/** O que cada taxa significa, em uma frase: a escolha é de prudência, não de gosto. */
const RATE_TEXT: Record<WithdrawalRate, string> = {
  0.04: "Tirar 4% ao ano é a regra clássica e a mais prudente.",
  0.05: "5% pede menos patrimônio, mas depende do juro real alto se manter.",
  0.06: "6% é o cenário otimista: só funciona se o juro real ficar alto por muitos anos.",
};

const RETURN_OPTIONS = REAL_RETURNS.map((value) => ({
  value,
  label: `${percentFormat.format(value * 100)}%`,
}));

const RETURN_TEXT: Record<RealReturn, string> = {
  0.03: "3% ao ano acima da inflação: um cenário conservador.",
  0.05: "5% ao ano acima da inflação: um meio-termo.",
  0.07: "7% ao ano acima da inflação: pede juro real alto por muitos anos.",
};

/** O que cada nível de gasto cobre, em uma frase. */
const LEVEL_TEXT: Record<FreedomLevel, (singleAverage: number) => string> = {
  fixed: () => "Só o que se repete todo mês: o mínimo para viver.",
  installments: () =>
    "Os fixos mais as parcelas de hoje (elas acabam, então a meta cai depois).",
  usual: (singleAverage) =>
    `Fixos, parcelas e o gasto médio com avulsos nos últimos 6 meses (${formatCurrencyBRL(singleAverage)} por mês).`,
};

/** Como cada nível é chamado na frase "contra R$ X de ...". */
const LEVEL_NOUN: Record<FreedomLevel, string> = {
  fixed: "gastos fixos",
  installments: "fixos e parcelas",
  usual: "gastos do padrão atual",
};

const SINGLES_BILL_ID = "singles-average";

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  /** Cada gasto fixo e cada parcela do mês: os degraus da escada. */
  fixedBills: FreedomBill[];
  installmentBills: FreedomBill[];
  /** O gasto médio com avulsos nos últimos 6 meses. */
  singleAverage: number;
  netWorth: number;
  /** Quanto se compra de ativos por mês, em média (o ritmo de aporte). */
  monthlyContribution: number;
  /** Os últimos 12 meses do patrimônio (ativos pelo custo e reserva), para a seção "Evolução". */
  history: WealthPoint[];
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
  fixedBills,
  installmentBills,
  singleAverage,
  netWorth,
  monthlyContribution,
  history,
  className,
}: FreedomCardProps) {
  const [rate, setRate] = useState<WithdrawalRate>(DEFAULT_WITHDRAWAL_RATE);
  const [realReturn, setRealReturn] = useState<RealReturn>(DEFAULT_REAL_RETURN);
  const [chosenLevel, setChosenLevel] = useState<FreedomLevel>("fixed");
  const levels = useMemo(
    () => getFreedomLevels({ fixedMonthly, installmentMonthly, singleAverage }),
    [fixedMonthly, installmentMonthly, singleAverage],
  );
  // O nível escolhido pode deixar de existir (a parcela acabou): volta ao primeiro.
  const level =
    levels.find((option) => option.level === chosenLevel) ?? levels[0];
  const freedom = useMemo(
    () => getFinancialFreedom({ monthly: level.monthly, netWorth, rate }),
    [level.monthly, netWorth, rate],
  );
  // As contas do nível escolhido: os avulsos entram como uma só, a média dos últimos 6 meses.
  const bills = useMemo<FreedomBill[]>(() => {
    const list = level.level === "fixed" ? fixedBills : [...fixedBills, ...installmentBills];
    return level.level === "usual"
      ? [...list, { id: SINGLES_BILL_ID, name: "Avulsos (média)", monthly: singleAverage }]
      : list;
  }, [level.level, fixedBills, installmentBills, singleAverage]);
  const steps = useMemo(
    () => getFreedomLadder({ bills, netWorth, rate, monthlyContribution, realReturn }),
    [bills, netWorth, rate, monthlyContribution, realReturn],
  );
  const insight = useMemo(
    () => getBiggestBillInsight(steps, { netWorth, monthlyContribution, realReturn }),
    [steps, netWorth, monthlyContribution, realReturn],
  );
  const [isAdjusting, setIsAdjusting] = useState(false);
  const toggleAdjust = useCallback(() => setIsAdjusting((value) => !value), []);
  const levelOptions = useMemo(
    () => levels.map(({ level: value, label }) => ({ value, label })),
    [levels],
  );

  return (
    <Card id="viver-de-renda" className={cn("@container flex flex-col sm:p-7", className)}>
      <PanelHeader
        title="Viver de renda"
        icon={Palmtree}
        aside={`gastos de ${monthName(month)}`}
      >
        {freedom && levels.length > 1 && (
          <SegmentedControl
            options={levelOptions}
            value={level.level}
            onChange={setChosenLevel}
            aria-label="Quais gastos a meta cobre"
          />
        )}
      </PanelHeader>

      <div className="flex flex-1 flex-col gap-5 pt-5">
        {freedom ? (
          <div className="grid gap-x-10 gap-y-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="flex min-w-0 flex-col gap-5">
            {levels.length > 1 && (
              <p className="text-[12.5px] leading-snug text-muted">{LEVEL_TEXT[level.level](singleAverage)}</p>
            )}

            <div className="flex flex-col gap-3.5">
              <p className="text-[14px] text-muted">Seu rendimento já paga</p>
              {freedom.share >= 1 ? (
                <p className="display text-[clamp(36px,6vw,56px)] leading-none tracking-[-0.045em] text-ink">
                  o ano todo
                </p>
              ) : (
                <p className="flex flex-wrap items-baseline gap-x-3 leading-none">
                  <span className="display text-[clamp(40px,7vw,64px)] tracking-[-0.045em] text-ink">
                    {formatDays(getCoveredDays(freedom.share))}
                  </span>
                  <span className="text-[18px] font-medium text-muted">do seu ano</span>
                </p>
              )}
              <YearGrid days={getCoveredDays(freedom.share)} />
              <p className="text-[13px] leading-snug text-muted">
                Cada quadradinho é um dia de {LEVEL_NOUN[level.level]}.{" "}
                <span className="money">{formatCurrencyBRL(freedom.passiveMonthly)}</span> por mês de rendimento, a{" "}
                {percentFormat.format(freedom.rate * 100)}%, contra{" "}
                <span className="money">{formatCurrencyBRL(level.monthly)}</span>.
              </p>
            </div>

            {insight && <BiggestBillNote insight={insight} />}

            </div>
            <FreedomLadder steps={steps} month={month} netWorth={freedom.netWorth} />
            <div className="flex flex-col gap-3 border-t border-line pt-4 @3xl:col-span-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 @2xl:flex-nowrap">
                <ul className="flex flex-wrap gap-2 @2xl:flex-nowrap">
                  <li className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] text-muted">
                    Saque <strong className="font-semibold text-ink">{percentFormat.format(rate * 100)}%</strong> ao ano
                  </li>
                  <li className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] text-muted">
                    Retorno <strong className="font-semibold text-ink">{percentFormat.format(realReturn * 100)}%</strong>{" "}
                    + inflação
                  </li>
                  <li className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] text-muted">
                    Aporte{" "}
                    <strong className="money font-semibold text-ink">{formatCurrencyBRL(monthlyContribution)}</strong>
                    /mês
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={toggleAdjust}
                  aria-expanded={isAdjusting}
                  className="flex min-h-11 flex-none items-center gap-1.5 whitespace-nowrap rounded-full border border-line px-4 text-[14px] font-medium text-ink transition-colors hover:bg-sunken"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
                  Ajustar
                </button>
              </div>
              {isAdjusting && (
                <div className="flex flex-col gap-4 rounded-2xl bg-sunken p-4">
                  <div className="flex flex-col gap-2">
                    <SegmentedControl
                      options={RATE_OPTIONS}
                      value={rate}
                      onChange={setRate}
                      aria-label="Quanto do patrimônio se pode tirar por ano"
                    />
                    <p className="text-[12.5px] leading-snug text-muted">{RATE_TEXT[rate]}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <SegmentedControl
                      options={RETURN_OPTIONS}
                      value={realReturn}
                      onChange={setRealReturn}
                      aria-label="Retorno real esperado por ano"
                    />
                    <p className="text-[12.5px] leading-snug text-muted">{RETURN_TEXT[realReturn]}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
            <p className="max-w-sm text-[13px] text-muted">
              Sem gastos fixos em {monthName(month)} não há o que cobrir.
              Cadastre-os no{" "}
              <Link
                href="/"
                className="font-semibold text-ink underline underline-offset-2"
              >
                painel
              </Link>{" "}
              para ver quanto é preciso ter investido.
            </p>
          </div>
        )}

        {!freedom && history.some((point) => point.total > 0) && (
          <div className="border-t border-line pt-5">
            <WealthSection history={history} />
          </div>
        )}

        <p className="mt-auto text-[12px] leading-relaxed text-muted">
          Uma simulação, não uma recomendação. Em reais de hoje, com aporte e retorno constantes, sem imposto sobre vendas nem folga para imprevistos.
        </p>
      </div>
    </Card>
  );
});
