"use client";

import { Lightbulb } from "lucide-react";
import { memo, useState } from "react";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { DEFAULT_ASSUMPTIONS } from "@/services/price-ceiling.service";
import type { PickedBatch, SuggestionGroup } from "@/services/suggestion.service";
import type { SuggestionKind } from "@/types/suggestion";

import { PanelHeader } from "./panel-header";
import { SuggestionRow } from "./suggestion-row";

const KIND_LABELS: Record<SuggestionKind, string> = {
  stock: "Ações",
  fii: "FIIs",
  etf: "ETFs",
  fixed: "Renda fixa",
};

const KIND_HINTS: Record<SuggestionKind, string> = {
  stock: "Pela maior margem de segurança do preço teto (o menor entre Bazin, Graham e Gordon).",
  fii: "Pela margem de segurança do preço teto de Bazin, o único método que serve a um fundo.",
  etf: "Sem preço teto: um ETF não tem lucro nem dividendo próprios para medir. Na ordem da pesquisa.",
  fixed: "Sem preço teto: o que importa é a taxa, o prazo, a liquidez e quem garante. Na ordem da pesquisa.",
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
export const SuggestionsCard = memo(function SuggestionsCard({ picked, groups, month, className }: SuggestionsCardProps) {
  const [chosen, setChosen] = useState<SuggestionKind | null>(null);
  const options = groups.map((group) => ({ value: group.kind, label: KIND_LABELS[group.kind] }));
  const group = groups.find((item) => item.kind === chosen) ?? groups[0];

  return (
    <Card id="sugestoes" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader
        title="Para estudar"
        icon={Lightbulb}
        aside={picked ? `Pesquisa de ${monthLabel(picked.month)}` : "Sugestões de compra"}
      />

      {!picked || !group ? (
        <p className="max-w-[60ch] text-[14px] leading-relaxed text-muted">
          Nenhuma pesquisa guardada ainda. Peça ao Claude a pesquisa do mês (cinco ações, cinco FIIs, cinco ETFs e cinco
          opções de renda fixa) e importe o arquivo em Configurações, em “Seus dados”.
        </p>
      ) : (
        <>
          {picked.month !== month && (
            <p className="text-[13px] text-muted">
              Não há pesquisa de {monthLabel(month)}. Esta é a mais recente antes dele.
            </p>
          )}
          <div className="flex">
            <SegmentedControl options={options} value={group.kind} onChange={setChosen} aria-label="Classe de ativo" />
          </div>
          <p className="text-[13px] text-muted">{KIND_HINTS[group.kind]}</p>
          <ol className="flex flex-col gap-4">
            {group.items.map((ranked) => (
              <SuggestionRow
                key={"ticker" in ranked.suggestion ? ranked.suggestion.ticker : ranked.suggestion.name}
                ranked={ranked}
              />
            ))}
          </ol>
          <p className="mt-auto text-[12px] leading-relaxed text-muted">
            Pesquisa feita em {formatResearchDate(picked.batch.researchedAt)} na web: preços e números mudam e podem estar
            errados, confira nas fontes antes de qualquer compra. O preço teto usa {DEFAULT_ASSUMPTIONS.minYield}% de
            yield mínimo (Bazin) e {DEFAULT_ASSUMPTIONS.requiredReturn}% de retorno com {DEFAULT_ASSUMPTIONS.growth}% de
            crescimento (Gordon). É uma lista para estudar, não uma recomendação de compra.
          </p>
        </>
      )}
    </Card>
  );
});
