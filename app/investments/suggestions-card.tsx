"use client";

import { Lightbulb } from "lucide-react";
import { memo, useState } from "react";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { DEFAULT_ASSUMPTIONS } from "@/services/price-ceiling.service";
import type {
  PickedBatch,
  SuggestionGroup,
} from "@/services/suggestion.service";
import type { SuggestionKind } from "@/types/suggestion";

import { PanelHeader } from "./panel-header";
import { SuggestionDetail } from "./suggestion-detail";
import { getSuggestionKey, RankHeader, SuggestionRow } from "./suggestion-row";

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const pvpFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const KIND_LABELS: Record<SuggestionKind, string> = {
  stock: "Ações",
  fii: "FIIs",
  etf: "ETFs",
  fixed: "Renda fixa",
};

const KIND_HINTS: Record<SuggestionKind, string> = {
  stock: "ordenada pela margem até o preço teto (o menor entre Bazin, Graham e Gordon)",
  fii: "ordenada pela margem até o preço teto (o menor entre yield mensal, yield anual e P/VP)",
  etf: "sem preço teto: um ETF não tem lucro nem dividendo próprios para medir. Na ordem da pesquisa",
  fixed: "sem preço teto: o que importa é a taxa, o prazo, a liquidez e quem garante. Na ordem da pesquisa",
};

interface SuggestionsCardProps {
  picked: PickedBatch | null;
  groups: SuggestionGroup[];
  /** O mês escolhido no topo da página: diz se a pesquisa mostrada é a dele ou a de um mês antes. */
  month: string;
  className?: string;
}

function formatResearchDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * "Para estudar": a pesquisa mensal de compras (top 5 de ações, FIIs, ETFs e renda fixa), feita fora do app e importada
 * em Configurações. Só mostra o que foi guardado: nada é buscado aqui. É material de estudo, não recomendação.
 */
export const SuggestionsCard = memo(function SuggestionsCard({
  picked,
  groups,
  month,
  className,
}: SuggestionsCardProps) {
  const [chosen, setChosen] = useState<SuggestionKind | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const options = groups.map((group) => ({
    value: group.kind,
    label: KIND_LABELS[group.kind],
  }));
  const group = groups.find((item) => item.kind === chosen) ?? groups[0];
  // Ao trocar de classe a escolha anterior não existe mais: vale o primeiro da lista.
  const selected =
    group?.items.find((item) => getSuggestionKey(item) === selectedKey) ??
    group?.items[0];

  return (
    <Card id="sugestoes" className={cn("@container flex flex-col sm:p-7", className)}>
      <PanelHeader
        title="Para estudar"
        icon={Lightbulb}
        aside={picked ? `Pesquisa de ${formatResearchDate(picked.batch.researchedAt)}` : "Sugestões de compra"}
      >
        {picked && group && (
          <SegmentedControl options={options} value={group.kind} onChange={setChosen} aria-label="Classe de ativo" />
        )}
      </PanelHeader>

      <div className="flex flex-1 flex-col gap-[18px] pt-[18px]">
        {!picked || !group ? (
          <p className="max-w-[60ch] text-[14px] leading-relaxed text-muted">
            Nenhuma pesquisa guardada ainda. Peça ao Claude a pesquisa do mês
            (cinco ações, cinco FIIs, cinco ETFs e cinco opções de renda fixa) e
            importe o arquivo em Configurações, em “Seus dados”.
          </p>
        ) : (
          <>
            {picked.month !== month && (
              <p className="text-[13px] text-muted">
                Não há pesquisa de {monthLabel(month)}. Esta é a mais recente
                antes dele.
              </p>
            )}
            <p className="text-[13px] text-muted">Pesquisa de {monthLabel(picked.month)}, {KIND_HINTS[group.kind]}.</p>
            <div className="grid items-start gap-5 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="flex min-w-0 flex-col gap-1.5">
                {group.items.some((item) => item.ceiling?.lowest) && <RankHeader />}
                <ol className="flex flex-col gap-1.5">
                  {group.items.map((ranked) => (
                    <SuggestionRow
                      key={getSuggestionKey(ranked)}
                      ranked={ranked}
                      isSelected={selected === ranked}
                      onSelect={setSelectedKey}
                    />
                  ))}
                </ol>
                {group.items.some((item) => item.ceiling?.lowest) && (
                  <p className="px-3.5 pt-2 text-[12px] leading-relaxed text-muted">
                    O ponto é a cotação; o traço claro, o preço teto. Quanto mais longo o trecho verde, mais desconto.
                    Todas as linhas usam a mesma escala.
                  </p>
                )}
              </div>
              {selected && <SuggestionDetail ranked={selected} researchedAt={formatResearchDate(picked.batch.researchedAt)} />}
            </div>
            <p className="mt-auto text-[12px] leading-relaxed text-muted">
              Pesquisa feita em {formatResearchDate(picked.batch.researchedAt)}{" "}
              na web: preços e números mudam e podem estar errados, confira nas
              fontes antes de qualquer compra. O preço teto usa{" "}
              {numberFormat.format(DEFAULT_ASSUMPTIONS.minYield)}% de yield mínimo (Bazin) e{" "}
              {numberFormat.format(DEFAULT_ASSUMPTIONS.requiredReturn)}% de retorno com{" "}
              {numberFormat.format(DEFAULT_ASSUMPTIONS.growth)}% de crescimento (Gordon). Nos FIIs, {numberFormat.format(DEFAULT_ASSUMPTIONS.fiiMonthlyYield)}% de yield ao mês,{" "}
              {numberFormat.format(DEFAULT_ASSUMPTIONS.fiiAnnualYield)}% ao ano e P/VP de {pvpFormat.format(DEFAULT_ASSUMPTIONS.fiiPvp)}. É uma lista
              para estudar, não uma recomendação de compra.
            </p>
          </>
        )}
      </div>
    </Card>
  );
});
