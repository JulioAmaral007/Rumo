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
  getCurrentStandard,
  getFinancialFreedom,
  getFreedomLadder,
  type FreedomBill,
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

const SINGLES_BILL_ID = "singles-average";

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  /** Cada gasto fixo e cada parcela que segue depois do mês: os degraus da escada. */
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
 * "Viver de renda": quanto precisa estar investido para o padrão de vida atual ser pago só pelo rendimento, quanto disso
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
  const monthly = getCurrentStandard({ fixedMonthly, installmentMonthly, singleAverage });
  const freedom = useMemo(() => getFinancialFreedom({ monthly, netWorth, rate }), [monthly, netWorth, rate]);
  // As contas do padrão atual: os avulsos entram como uma só, a média dos últimos 6 meses.
  const bills = useMemo<FreedomBill[]>(() => {
    const list = [...fixedBills, ...installmentBills];
    return singleAverage > 0
      ? [...list, { id: SINGLES_BILL_ID, name: "Avulsos (média)", monthly: singleAverage }]
      : list;
  }, [fixedBills, installmentBills, singleAverage]);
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

  return (
    <Card id="viver-de-renda" className={cn("@container flex flex-col sm:p-7", className)}>
      <PanelHeader title="Viver de renda" icon={Palmtree} aside={`gastos de ${monthName(month)}`} />

      <div className="flex flex-1 flex-col gap-5 pt-5">
        {freedom ? (
          <div className="grid gap-x-10 gap-y-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="flex min-w-0 flex-col gap-5">
            <p className="text-[12.5px] leading-snug text-muted">
              Seu padrão de vida atual: fixos, parcelas que seguem depois de {monthName(month)} e o gasto médio com avulsos nos últimos 6 meses (
              {formatCurrencyBRL(singleAverage)} por mês).
            </p>

            <div className="flex flex-col gap-3.5">
              {/* Diz a base (o patrimônio todo, sacando a taxa escolhida) para não parecer o mesmo número de
                  "Proventos", que mede só os proventos já recebidos contra os fixos. */}
              <p className="text-[14px] text-muted">
                Sacando {percentFormat.format(freedom.rate * 100)}% ao ano, seu patrimônio já paga
              </p>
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
                Cada quadradinho é um dia de gastos do padrão atual.{" "}
                <span className="money">{formatCurrencyBRL(freedom.passiveMonthly)}</span> por mês de saque contra{" "}
                <span className="money">{formatCurrencyBRL(monthly)}</span> de gastos. É o que o patrimônio sustentaria, não
                o que entra hoje: os proventos recebidos estão em &quot;Proventos&quot;.
              </p>
            </div>

            {insight && <BiggestBillNote insight={insight} />}

            </div>
            <FreedomLadder steps={steps} month={month} netWorth={freedom.netWorth} />
            <div className="flex flex-col gap-3 border-t border-line pt-4 @3xl:col-span-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 @2xl:flex-nowrap">
                <ul className="flex flex-wrap gap-2 @2xl:flex-nowrap">
                  <li className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] text-muted">
                    Saque <strong className="money font-semibold text-ink">{formatCurrencyBRL(monthly)}</strong>/mês (
                    {percentFormat.format(rate * 100)}% ao ano)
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
              Sem gastos em {monthName(month)} não há o que cobrir.
              Cadastre-os no{" "}
              <Link
                href="/home"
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
