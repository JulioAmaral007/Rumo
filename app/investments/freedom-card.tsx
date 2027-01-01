"use client";

import Link from "next/link";
import { memo, useMemo, useState } from "react";
import { Palmtree } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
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
import { getPaceOptions } from "@/services/investment-map.service";
import type { MonthKey } from "@/types/month";

import { formatShareExact, formatWholeReais } from "./asset-format";
import { FreedomSteps } from "./freedom-steps";
import { describeGoal, describeProgress } from "./freedom-time";
import { IncomeRoad } from "./income-road";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const toPercent = (value: number) => `${percentFormat.format(value * 100)}%`;

const daysFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Quanto do ano a renda de hoje já paga: "Hoje a renda já paga 2,7 dias do seu ano." */
function describeToday(share: number): string {
  const days = getCoveredDays(share);
  if (share >= 1) return "Hoje a renda já paga o seu ano inteiro.";
  if (days < 0.05) return "Hoje a renda ainda não paga um dia do seu ano.";
  const value = days >= 10 ? Math.round(days) : Math.round(days * 10) / 10;
  return `Hoje a renda já paga ${daysFormat.format(value)} ${value <= 1 ? "dia" : "dias"} do seu ano.`;
}

const RATE_OPTIONS = WITHDRAWAL_RATES.map((rate) => ({ value: rate, label: toPercent(rate) }));

/** O que cada taxa significa, em uma frase: a escolha é de prudência, não de gosto. */
const RATE_TEXT: Record<WithdrawalRate, string> = {
  0.04: "Tirar 4% ao ano é a regra clássica e a mais prudente.",
  0.05: "5% pede menos patrimônio, mas depende do juro real alto se manter.",
  0.06: "6% é o cenário otimista: só funciona se o juro real ficar alto por muitos anos.",
};

const RETURN_OPTIONS = REAL_RETURNS.map((value) => ({ value, label: toPercent(value) }));

const RETURN_TEXT: Record<RealReturn, string> = {
  0.03: "3% ao ano acima da inflação: um cenário conservador.",
  0.05: "5% ao ano acima da inflação: um meio-termo.",
  0.07: "7% ao ano acima da inflação: pede juro real alto por muitos anos.",
};

/** Só o que se repete todo mês, ou o padrão de vida inteiro (com as parcelas que seguem e os avulsos). */
type Scope = "fixed" | "all";

const SCOPE_OPTIONS: readonly { value: Scope; label: string }[] = [
  { value: "fixed", label: "Só fixos" },
  { value: "all", label: "Com parcelas" },
];

const SINGLES_BILL_ID = "singles-average";

/** O respiro lateral do card, que a estrada não tem: ela vai de uma borda à outra. */
const GUTTER = "px-[18px] sm:px-7 xl:px-8";

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  /** Cada gasto fixo e cada parcela que segue depois do mês: as linhas da escada. */
  fixedBills: FreedomBill[];
  installmentBills: FreedomBill[];
  /** O gasto médio com avulsos por mês (até 6 meses, desde o primeiro com gastos). */
  singleAverage: number;
  netWorth: number;
  /** O dinheiro novo por mês: a média das compras de ativos menos as vendas, mais `reserveDeposit`. */
  monthlyContribution: number;
  /** O valor fixo que vai para a reserva por mês; 0 sem ele. */
  reserveDeposit: number;
  /** O CDI de hoje sem a inflação (0,077 = 7,7%), para comparar com o retorno escolhido; `null` sem o IPCA. */
  cdiRealReturn: number | null;
  className?: string;
}

/**
 * "Viver de renda": a estrada até o rendimento do patrimônio pagar todas as contas, uma parada por conta. Só
 * conta: nada é buscado nem guardado (as escolhas voltam ao padrão ao recarregar).
 */
export const FreedomCard = memo(function FreedomCard(props: FreedomCardProps) {
  const { month, fixedMonthly, installmentMonthly, fixedBills, installmentBills, singleAverage } = props;
  const { netWorth, monthlyContribution, reserveDeposit, cdiRealReturn, className } = props;
  const [scope, setScope] = useState<Scope>("fixed");
  const [rate, setRate] = useState<WithdrawalRate>(DEFAULT_WITHDRAWAL_RATE);
  const [realReturn, setRealReturn] = useState<RealReturn>(DEFAULT_REAL_RETURN);
  const [isAdjusting, setIsAdjusting] = useState(false);
  // O aporte por mês a experimentar; `null` é o ritmo de hoje.
  const [pickedPace, setPickedPace] = useState<number | null>(null);
  const pace = pickedPace ?? monthlyContribution;
  const paceOptions = useMemo(
    () =>
      getPaceOptions(monthlyContribution).map((value) => ({
        value,
        label: value === 0 ? "Nada" : formatWholeReais(value),
        title: value === monthlyContribution ? `${formatCurrencyBRL(value)}, o seu ritmo de hoje` : formatCurrencyBRL(value),
      })),
    [monthlyContribution]
  );
  const isAll = scope === "all";
  const monthly = isAll ? getCurrentStandard({ fixedMonthly, installmentMonthly, singleAverage }) : fixedMonthly;
  const freedom = useMemo(() => getFinancialFreedom({ monthly, netWorth, rate }), [monthly, netWorth, rate]);
  // As contas: os avulsos entram como uma só, a média por mês.
  const bills = useMemo<FreedomBill[]>(() => {
    if (scope === "fixed") return fixedBills;
    const list = [...fixedBills, ...installmentBills];
    return singleAverage > 0 ? [...list, { id: SINGLES_BILL_ID, name: "Avulsos (média)", monthly: singleAverage }] : list;
  }, [scope, fixedBills, installmentBills, singleAverage]);
  const steps = useMemo(
    () => getFreedomLadder({ bills, netWorth, rate, monthlyContribution: pace, realReturn }),
    [bills, netWorth, rate, pace, realReturn]
  );
  const insight = useMemo(
    () => getBiggestBillInsight(steps, { netWorth, monthlyContribution: pace, realReturn }),
    [steps, netWorth, pace, realReturn]
  );
  const hasAnyCost = fixedMonthly > 0 || installmentMonthly > 0 || singleAverage > 0;

  if (!hasAnyCost) {
    return (
      <Card id="viver-de-renda" className={cn("flex flex-col gap-5", className)}>
        <CardTitle icon={Palmtree} title="Viver de renda" />
        <p className="text-[14px] text-muted">
          Sem gastos em {monthName(month)} não há o que cobrir. Cadastre-os no{" "}
          <Link href="/home" className="font-semibold text-ink underline underline-offset-2">
            painel
          </Link>{" "}
          para ver quanto é preciso ter investido.
        </p>
      </Card>
    );
  }

  const subtitle = [
    describeProgress(steps),
    insight ? `“${insight.name}” é ${toPercent(insight.share)} da meta.` : "",
    freedom ? describeToday(freedom.share) : "Veja com as parcelas, ou cadastre seus gastos fixos no painel.",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Card id="viver-de-renda" className={cn("@container overflow-hidden px-0! pb-0!", className)}>
      <div className={cn("flex flex-wrap items-center justify-between gap-x-8 gap-y-4 pb-6", GUTTER)}>
        <CardTitle icon={Palmtree} title={describeGoal(steps)} subtitle={subtitle} className="min-w-0 flex-[1_1_20rem]" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <strong className="text-[14px] font-bold text-ink">Aporte por mês</strong>
          <SegmentedControl options={paceOptions} value={pace} onChange={setPickedPace} aria-label="Aporte por mês" />
        </div>
      </div>

      {steps.length > 0 && <IncomeRoad steps={steps} />}

      <div className={cn("flex flex-col gap-6 py-7", GUTTER)}>
        {steps.length > 0 && <FreedomSteps steps={steps} month={month} heaviestId={insight ? (steps.at(-1)?.id ?? null) : null} />}
        <div className="flex flex-col gap-4 border-t border-line pt-5 @3xl:flex-row @3xl:items-start @3xl:gap-8">
          <div className="flex-none">
            <SegmentedControl options={SCOPE_OPTIONS} value={scope} onChange={setScope} aria-label="Quais gastos contar" />
          </div>
          <p className="money text-[13px] text-faint">
            Cada ponto da estrada é um ano, e cada conta soma às anteriores.{" "}
            {isAll &&
              `Conta os fixos, as parcelas que seguem depois de ${monthName(month)} e a média mensal de avulsos (até 6 meses, desde o primeiro com gastos no app). `}
            Usa aporte de {formatCurrencyBRL(pace)} por mês
            {pace === monthlyContribution
              ? `, o seu ritmo de hoje (compras menos vendas${reserveDeposit > 0 ? `, mais ${formatCurrencyBRL(reserveDeposit)} da reserva` : ""})`
              : ` (o seu ritmo de hoje é ${formatCurrencyBRL(monthlyContribution)})`}
            , retorno de {toPercent(realReturn)} acima da inflação e saque de {toPercent(rate)} ao ano, em reais de hoje, sem
            imposto sobre vendas. É uma simulação, não uma recomendação.{" "}
            <button
              type="button"
              onClick={() => setIsAdjusting((value) => !value)}
              aria-expanded={isAdjusting}
              className="relative cursor-pointer font-semibold text-ink underline underline-offset-4 before:absolute before:-inset-3 before:content-['']"
            >
              Ajustar
            </button>
          </p>
        </div>
        {isAdjusting && (
          <div className="grid gap-4 rounded-2xl bg-sunken p-4 @3xl:grid-cols-2">
            <div className="flex flex-col items-start gap-2">
              <SegmentedControl options={RATE_OPTIONS} value={rate} onChange={setRate} aria-label="Quanto do patrimônio se pode tirar por ano" />
              <p className="text-[12.5px] text-muted">{RATE_TEXT[rate]}</p>
            </div>
            <div className="flex flex-col items-start gap-2">
              <SegmentedControl options={RETURN_OPTIONS} value={realReturn} onChange={setRealReturn} aria-label="Retorno real esperado por ano" />
              <p className="text-[12.5px] text-muted">
                {RETURN_TEXT[realReturn]}
                {cdiRealReturn !== null &&
                  ` Hoje o CDI está ${formatShareExact(cdiRealReturn)} acima da inflação, antes do imposto.`}
              </p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
});
