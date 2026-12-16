"use client";

import { Check, TriangleAlert, X } from "lucide-react";
import { memo, useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  CHECKLIST_SOURCES,
  PRICE_CEILING_CHECKLISTS,
  type ChecklistGroup,
  type FiiKind,
} from "@/lib/price-ceiling/checklist";
import { cn } from "@/lib/utils";
import { countChecklist, type ChecklistMark, type PriceCeilingAsset } from "@/services/price-ceiling.service";

const FII_KIND_OPTIONS = [
  { value: "brick", label: "Tijolo" },
  { value: "paper", label: "Papel" },
] as const;

type Marks = ReadonlyMap<string, ChecklistMark>;

/** A chave de um indicador. Inclui o tipo de papel, para as marcas de ação e de FII não se misturarem. */
function itemKey(asset: PriceCeilingAsset, group: ChecklistGroup, name: string): string {
  return `${asset}:${group.title}:${name}`;
}

/** O número da pesquisa que corresponde ao indicador ("Payout" para "Payout e histórico"), se houver. */
function findFact(facts: { label: string; value: string }[], name: string): string | null {
  const wanted = name.toLowerCase();
  const fact = facts.find((item) => {
    const label = item.label.toLowerCase();
    return wanted.startsWith(label) || label.startsWith(wanted);
  });
  return fact ? fact.value : null;
}

function groupSummary(count: ReturnType<typeof countChecklist>): string {
  const parts = [
    count.pass > 0 ? `${count.pass} passou` : null,
    count.warn > 0 ? `${count.warn} atenção` : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(" · ") : "a verificar";
}

/** Os três botões de um indicador: passou, atenção e limpar. A cor reforça; o ícone e o rótulo dizem. */
function MarkButtons({ name, mark, onMark }: { name: string; mark: ChecklistMark | undefined; onMark: (mark: ChecklistMark | null) => void }) {
  const base = "grid h-10 w-11 place-items-center rounded-[10px] transition-colors";
  return (
    <div role="group" aria-label={`${name}: resultado`} className="flex flex-none gap-0.5 rounded-xl bg-surface p-0.5">
      <button
        type="button"
        aria-label="Passou"
        aria-pressed={mark === "pass"}
        onClick={() => onMark("pass")}
        className={cn(base, mark === "pass" ? "bg-lime text-on-lime" : "text-faint hover:bg-raised")}
      >
        <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Atenção"
        aria-pressed={mark === "warn"}
        onClick={() => onMark("warn")}
        className={cn(base, mark === "warn" ? "bg-bad text-on-ink" : "text-faint hover:bg-raised")}
      >
        <TriangleAlert className="h-4 w-4" strokeWidth={2.4} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Limpar marca"
        title="Limpar marca"
        onClick={() => onMark(null)}
        className={cn(base, "text-faint hover:bg-raised")}
      >
        <X className="h-4 w-4" strokeWidth={2.6} aria-hidden />
      </button>
    </div>
  );
}

interface PriceCeilingChecklistProps {
  asset: PriceCeilingAsset;
  /** Os números de apoio da sugestão aberta no cálculo, mostrados ao lado dos indicadores que batem. */
  facts: { label: string; value: string }[];
  ticker: string | null;
}

/**
 * "Antes de comprar": o preço teto só diz se o preço está bom, não se a empresa ou o fundo é bom. Cada indicador tem
 * três estados: sem marca ("a verificar", nunca "passou"), passou ou atenção. As marcas ficam só na tela (somem ao
 * recarregar) e trocar entre ação e FII não as apaga. Texto fixo em `lib/price-ceiling/checklist.ts`.
 */
export const PriceCeilingChecklist = memo(function PriceCeilingChecklist({ asset, facts, ticker }: PriceCeilingChecklistProps) {
  const [marks, setMarks] = useState<Marks>(new Map());
  const [fiiKind, setFiiKind] = useState<FiiKind>("brick");
  const isFii = asset === "fii";

  // Num FII, só os grupos do tipo escolhido (e os de todos os FIIs) entram na conta.
  const groups = useMemo(
    () => PRICE_CEILING_CHECKLISTS[asset].filter((group) => !isFii || !group.kind || group.kind === fiiKind),
    [asset, isFii, fiiKind],
  );
  const keysByGroup = useMemo(
    () => groups.map((group) => group.items.map((item) => itemKey(asset, group, item.name))),
    [groups, asset],
  );
  const total = countChecklist(keysByGroup.flat().map((key) => marks.get(key)));

  const setMark = useCallback((key: string, mark: ChecklistMark | null) => {
    setMarks((current) => {
      const next = new Map(current);
      if (mark === null || current.get(key) === mark) next.delete(key);
      else next.set(key, mark);
      return next;
    });
  }, []);
  const clear = useCallback(() => setMarks(new Map()), []);

  const legend = [
    { id: "pass", label: "passou", count: total.pass, swatch: "bg-lime" },
    { id: "warn", label: "atenção", count: total.warn, swatch: "bg-bad" },
    { id: "pending", label: "a verificar", count: total.pending, swatch: "bg-raised" },
  ];

  return (
    <section aria-label="Antes de comprar" className="flex flex-col gap-4 border-t border-line pt-[22px]">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex max-w-[620px] flex-col gap-1">
          <h3 className="text-[18px] font-semibold text-ink">Antes de comprar, {isFii ? "o fundo" : "a empresa"}</h3>
          <p className="text-[13px] leading-relaxed text-muted">
            O teto diz se o preço está bom. Isto diz se {isFii ? "o fundo" : "a empresa"} está.
            {ticker ? ` Os números de ${ticker} já vêm preenchidos; o resto é com você.` : " Marque cada indicador depois de conferir."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted" aria-live="polite">
          {legend.map((item) => (
            <span key={item.id} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("h-2.5 w-2.5 rounded-[3px]", item.swatch)} />
              <strong className="font-semibold text-ink">{item.count}</strong> {item.label}
            </span>
          ))}
          {total.pass + total.warn > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              Limpar marcas
            </Button>
          )}
        </div>
      </div>

      <div
        role="img"
        aria-label={`${total.total} indicadores: ${total.pass} passaram, ${total.warn} pedem atenção, ${total.pending} a verificar`}
        className="flex h-2.5 gap-[3px]"
      >
        {legend
          .filter((item) => item.count > 0)
          .map((item) => (
            <div
              key={item.id}
              className={cn("motion-size rounded-[3px]", item.swatch)}
              style={{ flex: `${item.count} 1 0px` }}
            />
          ))}
      </div>

      {isFii && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SegmentedControl options={FII_KIND_OPTIONS} value={fiiKind} onChange={setFiiKind} aria-label="Tipo de FII" />
          <p className="text-[12.5px] text-muted">Só os indicadores do tipo escolhido entram na conta.</p>
        </div>
      )}

      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
        {groups.map((group, groupIndex) => {
          const count = countChecklist(keysByGroup[groupIndex].map((key) => marks.get(key)));
          return (
            <div key={group.title} className="flex flex-col rounded-2xl border border-line bg-sunken px-[18px] pt-1.5 pb-2">
              <div className="flex items-center justify-between gap-3 pt-3 pb-2">
                <h4 className="text-[14px] font-semibold text-ink">{group.title}</h4>
                <span className="text-[12px] text-muted">{groupSummary(count)}</span>
              </div>
              {group.items.map((item) => {
                const key = itemKey(asset, group, item.name);
                const mark = marks.get(key);
                const value = findFact(facts, item.name);
                return (
                  <div key={key} className="flex items-center gap-3.5 border-t border-line py-2.5">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[14px] font-semibold text-ink">
                        {item.name}
                        {value && (
                          <span className={cn("money ml-2 font-bold", mark === "pass" ? "text-good" : mark === "warn" ? "text-bad" : "text-muted")}>
                            {value}
                          </span>
                        )}
                      </span>
                      <span className="text-[12px] leading-snug text-muted">{item.check}</span>
                    </div>
                    <MarkButtons name={item.name} mark={mark} onMark={(next) => setMark(key, next)} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <p className="text-[12px] leading-relaxed text-muted">
        Sem marca = a verificar, nunca &ldquo;passou&rdquo;. Os atalhos mudam com os juros e o setor, e nenhum indicador
        vale sozinho: um grave (dívida alta, vacância financeira alta) pesa mais do que a barra mostra. Pesquisa de
        dezembro de 2026, em material público; não é recomendação de compra.{" "}
        {CHECKLIST_SOURCES[asset].map((source, index) => (
          <span key={source.url}>
            {index > 0 && " · "}
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {source.label}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
});
