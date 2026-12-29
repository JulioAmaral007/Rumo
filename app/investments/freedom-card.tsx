"use client";

import Link from "next/link";
import { memo, useMemo, useState } from "react";
import { Palmtree, ListOrdered } from "lucide-react";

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
import type { MonthKey } from "@/types/month";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { formatShareExact } from "./asset-format";
import { describeLadder } from "./freedom-headline";
import { FreedomLadder } from "./freedom-ladder";
import { formatDays, YearGrid } from "./freedom-year";
import { WealthSection } from "./wealth-card";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const toPercent = (value: number) => `${percentFormat.format(value * 100)}%`;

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

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  /** Cada gasto fixo e cada parcela que segue depois do mês: as linhas da escada. */
  fixedBills: FreedomBill[];
  installmentBills: FreedomBill[];
  /** O gasto médio com avulsos nos últimos 6 meses. */
  singleAverage: number;
  netWorth: number;
  /** Quanto se compra de ativos por mês, em média (o ritmo de aporte). */
  monthlyContribution: number;
  /** Os últimos 12 meses do patrimônio, para quando não há gastos a medir. */
  history: WealthPoint[];
  /** O CDI de hoje sem a inflação (0,077 = 7,7%), para comparar com o retorno escolhido; `null` sem o IPCA. */
  cdiRealReturn: number | null;
  className?: string;
}

/**
 * "Viver de renda": quantos dias do ano o rendimento do patrimônio já paga e em quanto tempo ele paga cada conta. Só
 * conta: nada é buscado nem guardado (as escolhas voltam ao padrão ao recarregar).
 */
export const FreedomCard = memo(function FreedomCard(props: FreedomCardProps) {
  const { month, fixedMonthly, installmentMonthly, fixedBills, installmentBills, singleAverage } = props;
  const { netWorth, monthlyContribution, history, cdiRealReturn, className } = props;
  const [scope, setScope] = useState<Scope>("fixed");
  const [rate, setRate] = useState<WithdrawalRate>(DEFAULT_WITHDRAWAL_RATE);
  const [realReturn, setRealReturn] = useState<RealReturn>(DEFAULT_REAL_RETURN);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const isAll = scope === "all";
  const monthly = isAll ? getCurrentStandard({ fixedMonthly, installmentMonthly, singleAverage }) : fixedMonthly;
  const freedom = useMemo(() => getFinancialFreedom({ monthly, netWorth, rate }), [monthly, netWorth, rate]);
  // As contas: os avulsos entram como uma só, a média dos últimos 6 meses.
  const bills = useMemo<FreedomBill[]>(() => {
    if (scope === "fixed") return fixedBills;
    const list = [...fixedBills, ...installmentBills];
    return singleAverage > 0 ? [...list, { id: SINGLES_BILL_ID, name: "Avulsos (média)", monthly: singleAverage }] : list;
  }, [scope, fixedBills, installmentBills, singleAverage]);
  const steps = useMemo(
    () => getFreedomLadder({ bills, netWorth, rate, monthlyContribution, realReturn }),
    [bills, netWorth, rate, monthlyContribution, realReturn]
  );
  const insight = useMemo(
    () => getBiggestBillInsight(steps, { netWorth, monthlyContribution, realReturn }),
    [steps, netWorth, monthlyContribution, realReturn]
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
        {history.some((point) => point.total > 0) && <WealthSection history={history} />}
      </Card>
    );
  }

  const days = freedom ? getCoveredDays(freedom.share) : 0;
  const title = !freedom
    ? "Sem gastos fixos, não há o que cobrir"
    : freedom.share >= 1
      ? "Seus investimentos já pagam o seu ano inteiro"
      : days < 0.05
        ? "Seus investimentos ainda não pagam um dia do seu ano"
        : `Seus investimentos já pagam ${formatDays(days)} do seu ano`;
  const costName = isAll ? "gastos do padrão atual" : "gastos fixos";

  return (
    <Card id="viver-de-renda" className={cn("@container", className)}>
      <div className="grid gap-x-14 gap-y-8 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-[22px]">
          <CardTitle
            icon={Palmtree}
            title={title}
            subtitle={
              freedom
                ? `São ${formatCurrencyBRL(freedom.passiveMonthly)} por mês, sacando ${toPercent(rate)} ao ano, para ${formatCurrencyBRL(monthly)} de ${costName}.`
                : "Veja com as parcelas, ou cadastre seus gastos fixos no painel."
            }
          />
          <YearGrid days={days} />
          <div className="flex flex-col items-start gap-2">
            <SegmentedControl options={SCOPE_OPTIONS} value={scope} onChange={setScope} aria-label="Quais gastos contar" />
            {isAll && (
              <p className="text-[12.5px] text-muted">
                Fixos, parcelas que seguem depois de {monthName(month)} e a média de avulsos dos últimos 6 meses.
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {steps.length > 0 && (
            <>
              <CardTitle
                icon={ListOrdered}
                title={describeLadder(steps, insight !== null)}
                subtitle={`Quando a renda paga cada conta, somando às de cima.${insight ? ` “${insight.name}” é ${toPercent(insight.share)} da meta.` : ""}`}
              />
              <FreedomLadder key={scope} steps={steps} month={month} heaviestId={insight ? (steps.at(-1)?.id ?? null) : null} />
            </>
          )}
          <p className="money mt-auto text-[13px] text-faint">
            Conta aporte de {formatCurrencyBRL(monthlyContribution)} por mês e retorno de {toPercent(realReturn)} acima da
            inflação, em reais de hoje, sem imposto sobre vendas. É uma simulação, não uma recomendação.{" "}
            <button
              type="button"
              onClick={() => setIsAdjusting((value) => !value)}
              aria-expanded={isAdjusting}
              className="relative cursor-pointer font-semibold text-ink underline underline-offset-4 before:absolute before:-inset-3 before:content-['']"
            >
              Ajustar
            </button>
          </p>
          {isAdjusting && (
            <div className="flex flex-col gap-4 rounded-2xl bg-sunken p-4">
              <div className="flex flex-col gap-2">
                <SegmentedControl options={RATE_OPTIONS} value={rate} onChange={setRate} aria-label="Quanto do patrimônio se pode tirar por ano" />
                <p className="text-[12.5px] text-muted">{RATE_TEXT[rate]}</p>
              </div>
              <div className="flex flex-col gap-2">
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
      </div>
    </Card>
  );
});
