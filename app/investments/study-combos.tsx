"use client";

import { useMemo, useState } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { countComboRounds, getStudyCombos, type StudyCombo } from "@/services/study-combo.service";
import type { SuggestionGroup } from "@/services/suggestion.service";
import type { AssetSummary } from "@/types/asset";

import { FoldButton, FoldPanel } from "./fold";

const KIND_NAMES = { stock: "Ação", fii: "FII", etf: "ETF" } as const;

function Combo({ combo }: { combo: StudyCombo }) {
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-[16px] border border-line p-4">
      <ul className="flex flex-col gap-1.5">
        {combo.legs.map((leg) => (
          <li key={leg.ticker} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold text-ink">
                {leg.units} × {leg.ticker}
              </span>
              <span className="block text-[12px] text-muted">
                {KIND_NAMES[leg.kind]} · {formatCurrencyBRL(leg.price)} cada{leg.isOwned && " · na carteira"}
              </span>
            </span>
            <span className="money flex-none text-[14px] text-ink">{formatCurrencyBRL(leg.cost)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-auto border-t border-line pt-2 text-[12.5px] text-muted">
        Total <span className="money font-semibold text-ink">{formatCurrencyBRL(combo.total)}</span> · sobra{" "}
        <span className="money">{formatCurrencyBRL(combo.leftover)}</span>
      </p>
      {combo.warnings.map((warning) => (
        <p key={warning} className="flex items-start gap-1.5 text-[12px] text-muted">
          <TriangleAlert className="mt-0.5 h-3 w-3 flex-none text-bad" aria-hidden />
          {warning}
        </p>
      ))}
    </li>
  );
}

interface StudyCombosProps {
  /** As sugestões da pesquisa mais recente, já ordenadas. */
  groups: SuggestionGroup[];
  /** Data da pesquisa, "YYYY-MM-DD": os preços são os dela. */
  researchedAt: string;
  budget: number;
  summary: AssetSummary;
  savings: number;
  className?: string;
}

/** "Cabe no aporte": combinações da pesquisa do mês que o valor a investir paga, para estudar. */
export function StudyCombos({ groups, researchedAt, budget, summary, savings, className }: StudyCombosProps) {
  const [round, setRound] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const rounds = useMemo(() => countComboRounds(groups), [groups]);
  const combos = useMemo(
    () => getStudyCombos({ groups, budget, offset: rounds > 0 ? round % rounds : 0, summary, savings }),
    [groups, budget, round, rounds, summary, savings],
  );

  return (
    <section aria-label="Cabe no aporte" className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-semibold text-ink">Para estudar: cabe em {formatCurrencyBRL(budget)}</h3>
          <FoldButton
            isCollapsed={isCollapsed}
            subject="as sugestões que cabem no aporte"
            onToggle={() => setIsCollapsed((current) => !current)}
          />
        </div>
        {!isCollapsed && rounds > 1 && combos.length > 0 && (
          <button
            type="button"
            onClick={() => setRound((current) => current + 1)}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-sunken"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            Outras opções
          </button>
        )}
      </div>
      <FoldPanel isCollapsed={isCollapsed} innerClassName="flex flex-col gap-3 pt-3">
        {combos.length > 0 ? (
          <ul className="grid gap-3 @lg:grid-cols-2">
            {combos.map((combo) => (
              <Combo key={combo.id} combo={combo} />
            ))}
          </ul>
        ) : (
          <p className="text-[13.5px] text-muted">Nenhuma combinação da pesquisa cabe nesse valor.</p>
        )}
        <p className="text-[12px] text-faint">
          Preços da pesquisa de {researchedAt.slice(0, 10).split("-").reverse().join("/")}: confira a cotação. Renda fixa
          fica de fora por não ter preço por unidade. Não é recomendação.
        </p>
      </FoldPanel>
    </section>
  );
}
