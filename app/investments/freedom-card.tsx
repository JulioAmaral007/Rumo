"use client";

import { Palmtree } from "lucide-react";
import Link from "next/link";
import { memo, useMemo, useState } from "react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import {
  DEFAULT_WITHDRAWAL_RATE,
  WITHDRAWAL_RATES,
  getFinancialFreedom,
  type FinancialFreedom,
  type WithdrawalRate,
} from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

import { formatShareExact } from "./asset-format";
import { PanelHeader } from "./panel-header";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

const RATE_OPTIONS = WITHDRAWAL_RATES.map((rate) => ({ value: rate, label: `${percentFormat.format(rate * 100)}%` }));

/** O que cada taxa significa, em uma frase: a escolha é de prudência, não de gosto. */
const RATE_TEXT: Record<WithdrawalRate, string> = {
  0.04: "A regra clássica: tirar 4% ao ano, já descontada a inflação, costuma durar décadas sem gastar o principal. É a leitura mais prudente.",
  0.05: "Conta com o juro real alto do Tesouro IPCA+ no Brasil. Pede menos patrimônio, mas depende de esse juro se manter.",
  0.06: "O cenário otimista: só se sustenta se o juro real líquido ficar em 6% ou mais por muitos anos.",
};

/** Os marcos da barra, para ler o caminho andado sem precisar de eixo. */
const MILESTONES = [0.25, 0.5, 0.75] as const;

function Progress({ freedom }: { freedom: FinancialFreedom }) {
  const fill = Math.min(freedom.share, 1);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] text-muted">
          Você tem <strong className="money font-semibold text-ink">{formatCurrencyBRL(freedom.netWorth)}</strong>
        </p>
        <p className="display text-[26px] leading-none tracking-[-0.03em] text-ink">{formatShareExact(freedom.share)}</p>
      </div>
      <div
        className="relative h-3 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label="Patrimônio de hoje contra a meta"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fill * 100)}
      >
        <span
          className="block h-full rounded-full bg-lime motion-size"
          // Um começo pequeno ainda aparece na barra.
          style={{ width: `${freedom.netWorth > 0 ? Math.max(fill * 100, 1.5) : 0}%` }}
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
            Faltam <strong className="money font-semibold text-ink">{formatCurrencyBRL(freedom.missing)}</strong> para a
            meta.
          </>
        ) : (
          "Meta alcançada: o patrimônio já paga os gastos fixos."
        )}
      </p>
    </div>
  );
}

interface FreedomCardProps {
  /** O mês do calendário: o patrimônio é o de hoje, então os gastos também. */
  month: MonthKey;
  fixedMonthly: number;
  installmentMonthly: number;
  netWorth: number;
  className?: string;
}

/**
 * "Viver de renda": quanto precisa estar investido para os gastos fixos do painel serem pagos só pelo rendimento, na
 * taxa de retirada escolhida, e quanto disso já existe. Só conta: nada é buscado nem guardado (a taxa volta à padrão ao
 * recarregar).
 */
export const FreedomCard = memo(function FreedomCard({
  month,
  fixedMonthly,
  installmentMonthly,
  netWorth,
  className,
}: FreedomCardProps) {
  const [rate, setRate] = useState<WithdrawalRate>(DEFAULT_WITHDRAWAL_RATE);
  const freedom = useMemo(
    () => getFinancialFreedom({ fixedMonthly, installmentMonthly, netWorth, rate }),
    [fixedMonthly, installmentMonthly, netWorth, rate]
  );

  return (
    <Card id="viver-de-renda" className={cn("@container flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Viver de renda" icon={Palmtree} aside={`gastos fixos de ${monthName(month)}`} />

      {freedom ? (
        <div className="grid gap-7 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:gap-10">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <p className="text-[14px] text-muted">Para os gastos fixos saírem só do rendimento, é preciso ter</p>
              <p className="display text-[clamp(32px,3vw,40px)] leading-none tracking-[-0.035em] text-ink">
                <BigMoney value={freedom.target} />
              </p>
              <p className="text-[13px] text-muted">
                <span className="money">{formatCurrencyBRL(fixedMonthly)}</span> por mês × 12 ÷{" "}
                {percentFormat.format(freedom.rate * 100)}% = {percentFormat.format(freedom.multiple)} vezes o gasto do
                ano.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <SegmentedControl
                options={RATE_OPTIONS}
                value={rate}
                onChange={setRate}
                aria-label="Quanto do patrimônio se pode tirar por ano"
              />
              <p className="text-[12.5px] leading-snug text-muted">{RATE_TEXT[rate]}</p>
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <Progress freedom={freedom} />
            <div className="rounded-2xl bg-sunken px-4 py-3">
              <p className="text-[13px] text-muted">Hoje, nessa taxa, o patrimônio pagaria por mês</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span className="display text-[26px] leading-none tracking-[-0.03em] text-ink">
                  <BigMoney value={freedom.passiveMonthly} />
                </span>
                <span className="text-[13px] text-muted">dos {formatCurrencyBRL(fixedMonthly)} de fixos</span>
              </p>
            </div>
          </div>
        </div>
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
        {freedom?.targetWithInstallments != null && (
          <>
            Contando as parcelas de hoje ({formatCurrencyBRL(installmentMonthly)} por mês), a meta seria{" "}
            {formatCurrencyBRL(freedom.targetWithInstallments)}.{" "}
          </>
        )}
        Uma simulação, não uma recomendação. O patrimônio é o de hoje (ativos pela cotação e o guardado a CDI); só os
        gastos fixos entram, porque parcelas e avulsos acabam. A taxa já é descontada da inflação, e a meta sobe se os
        gastos subirem. Não conta imposto sobre o que se vende, nem folga para saúde e imprevistos.
      </p>
    </Card>
  );
});
