"use client";

import { useState } from "react";
import { Landmark, Plus } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Portfolio, PortfolioSummary, Position } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { InvestmentForm } from "./investment-form";
import { YieldSettingsForm } from "./yield-settings-form";

interface InvestmentsCardProps {
  summary: PortfolioSummary;
  rates: Pick<Portfolio, "cdiRate" | "cdiPercent">;
  className?: string;
}

function Row({ position, month }: { position: Position; month: MonthKey }) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="Editar"
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-sunken"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ink">{position.investment.name}</span>
          <span className="block text-[12px] text-good">+{formatCurrencyBRL(position.monthYield)} no mês</span>
        </span>
        <span className="money flex-none text-[15px] font-semibold text-ink">
          {formatCurrencyBRL(position.balance)}
        </span>
        <span className="sr-only">, editar</span>
      </button>
      {isEditing && (
        <Sheet title="Editar valor" onClose={() => setIsEditing(false)}>
          <InvestmentForm key={month} month={month} position={position} onClose={() => setIsEditing(false)} />
        </Sheet>
      )}
    </li>
  );
}

/** O dinheiro guardado: quanto há no mês escolhido no topo e quanto cada valor rende nele. */
export function InvestmentsCard({ summary, rates, className }: InvestmentsCardProps) {
  const [sheet, setSheet] = useState<"add" | "rates" | null>(null);
  const { month, positions, firstMonth } = summary;
  const isFirstUse = firstMonth === null;
  const percent = String(rates.cdiPercent).replace(".", ",");
  const close = () => setSheet(null);

  return (
    <Card id="guardado" className={cn("flex flex-col", className)}>
      <CardHeader icon={Landmark} title="Guardado" aside={isFirstUse ? undefined : `em ${monthName(month)}`}>
        <Button variant="outline" size="sm" onClick={() => setSheet("rates")} title="Mudar a taxa">
          {percent}% do CDI
        </Button>
      </CardHeader>

      {positions.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            {firstMonth === null
              ? "Anote o que você tem guardado e veja quanto rende por mês."
              : `Nada guardado ainda neste mês. O primeiro valor entra em ${monthShortLabel(firstMonth)}.`}
          </p>
          <Button onClick={() => setSheet("add")}>
            <Plus className="h-[18px] w-[18px]" /> Guardar um valor
          </Button>
        </div>
      ) : (
        <>
          <p className="display text-[clamp(32px,3.4vw,40px)] leading-tight text-ink">
            <BigMoney value={summary.total} />
          </p>
          <p className="mt-0.5 mb-4 text-[13px] text-muted">
            Rende <strong className="font-semibold text-good">+{formatCurrencyBRL(summary.monthYield)}</strong> no mês
          </p>
          <ul className="flex flex-col">
            {positions.map((position) => (
              <Row key={position.investment.id} position={position} month={month} />
            ))}
          </ul>
          {/* `mt-auto`: quando o card estica, o botão fica no rodapé. */}
          <div className="mt-auto pt-3">
            <Button variant="outline" onClick={() => setSheet("add")} className="w-full">
              <Plus className="h-[18px] w-[18px]" /> Guardar um valor
            </Button>
          </div>
        </>
      )}

      {sheet === "add" && (
        <Sheet title="Guardar um valor" onClose={close}>
          <InvestmentForm key={month} month={month} onClose={close} />
        </Sheet>
      )}
      {sheet === "rates" && (
        <Sheet title="Taxa de rendimento" onClose={close}>
          <YieldSettingsForm cdiRate={rates.cdiRate} cdiPercent={rates.cdiPercent} onDone={close} />
        </Sheet>
      )}
    </Card>
  );
}
