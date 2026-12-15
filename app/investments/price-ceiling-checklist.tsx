"use client";

import { ClipboardCheck } from "lucide-react";
import { memo, useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ToggleCheck } from "@/components/ui/toggle-check";
import {
  CHECKLIST_SOURCES,
  PRICE_CEILING_CHECKLISTS,
  type ChecklistGroup,
  type FiiKind,
} from "@/lib/price-ceiling/checklist";
import { cn } from "@/lib/utils";
import { readChecklist, type ChecklistLevel, type PriceCeilingAsset } from "@/services/price-ceiling.service";

const FII_KIND_OPTIONS = [
  { value: "brick", label: "Tijolo" },
  { value: "paper", label: "Papel" },
] as const;

/** O que cada fração diz, em palavras (a barra e a cor só reforçam). */
const LEVEL_TEXT: Record<ChecklistLevel, string> = {
  none: "Marque os indicadores que passaram na sua análise.",
  low: "Passou em poucos: cautela.",
  half: "Passou em metade ou mais: veja o que ficou de fora antes de decidir.",
  most: "Passou na maior parte: confira o que falta.",
  all: "Passou em todos os indicadores.",
};

/** A chave de um indicador. Inclui o tipo de papel, para as marcas de ação e de FII não se misturarem. */
function itemKey(asset: PriceCeilingAsset, group: ChecklistGroup, name: string): string {
  return `${asset}:${group.title}:${name}`;
}

/**
 * "O que verificar": o preço teto só diz se o preço está bom, não se a empresa ou o fundo é bom. Cada indicador tem
 * uma marca de "passou", e a barra mostra quantos passaram. As marcas ficam só na tela (somem ao recarregar) e valem
 * para a análise em andamento; trocar entre ação e FII não as apaga. Texto fixo em `lib/price-ceiling/checklist.ts`.
 */
export const PriceCeilingChecklist = memo(function PriceCeilingChecklist({ asset }: { asset: PriceCeilingAsset }) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [fiiKind, setFiiKind] = useState<FiiKind>("brick");
  const isFii = asset === "fii";

  // Num FII, só os grupos do tipo escolhido (e os de todos os FIIs) entram na conta.
  const groups = useMemo(
    () => PRICE_CEILING_CHECKLISTS[asset].filter((group) => !isFii || !group.kind || group.kind === fiiKind),
    [asset, isFii, fiiKind]
  );
  const keys = useMemo(
    () => groups.flatMap((group) => group.items.map((item) => itemKey(asset, group, item.name))),
    [groups, asset]
  );
  const reading = readChecklist(keys.filter((key) => checked.has(key)).length, keys.length);
  const pending = groups.flatMap((group) =>
    group.items.filter((item) => !checked.has(itemKey(asset, group, item.name))).map((item) => item.name)
  );

  const toggle = useCallback((key: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);
  const clear = useCallback(() => setChecked(new Set()), []);

  return (
    <details open className="rounded-[20px] border border-line bg-sunken px-4 py-3.5 sm:px-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <ClipboardCheck className="h-[18px] w-[18px] flex-none" strokeWidth={1.8} aria-hidden />
        {isFii ? "O que verificar num FII antes de comprar" : "O que verificar numa ação antes de comprar"}
      </summary>

      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        O preço teto só diz se o preço está bom. Confira também{isFii ? " o fundo" : " a empresa"} e marque cada
        indicador que passou. Os valores de referência são atalhos, não regras: mudam com os juros e com o setor, e
        nenhum indicador vale sozinho.
      </p>

      {isFii && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <SegmentedControl options={FII_KIND_OPTIONS} value={fiiKind} onChange={setFiiKind} aria-label="Tipo de FII" />
          <p className="text-[12.5px] text-muted">Só os indicadores do tipo escolhido entram na conta.</p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2.5 rounded-[16px] bg-surface p-4 ring-1 ring-inset ring-line">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-[15px] font-semibold text-ink" aria-live="polite">
            {reading.done} de {reading.total} passaram
            <span className="ml-2 text-[13px] font-normal text-muted">{LEVEL_TEXT[reading.level]}</span>
          </p>
          {reading.done > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              Limpar marcas
            </Button>
          )}
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-raised" aria-hidden>
          <div
            className={cn("h-full rounded-full motion-size", reading.level === "all" ? "bg-surplus" : "bg-lime")}
            style={{ width: `${Math.round(reading.ratio * 100)}%` }}
          />
        </div>
        {reading.done > 0 && pending.length > 0 && (
          <p className="text-[12.5px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Ainda sem marca:</span> {pending.join(", ")}.
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-x-10 gap-y-5 @3xl:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title} className="flex flex-col gap-3">
            <h3 className="text-[14px] font-semibold text-ink">{group.title}</h3>
            <ul className="flex flex-col gap-3">
              {group.items.map((item) => {
                const key = itemKey(asset, group, item.name);
                return (
                  <li key={key} className="flex items-start gap-3 [&>button]:mt-px">
                    <ToggleCheck
                      checked={checked.has(key)}
                      onClick={() => toggle(key)}
                      aria-label={`${item.name}: passou`}
                    />
                    <p className="text-[13px] leading-relaxed text-muted">
                      <span className="font-semibold text-ink">{item.name}. </span>
                      {item.check}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-faint">
        A leitura é uma contagem simples, sem pesos: um indicador grave (dívida alta, vacância financeira alta) pesa
        mais do que a barra mostra, então olhe o que ficou sem marca. Não é recomendação de compra. Pesquisa de dezembro
        de 2026, em material público e não em relatórios de empresas.{" "}
        {CHECKLIST_SOURCES[asset].map((source, index) => (
          <span key={source.url}>
            {index > 0 && " · "}
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {source.label}
            </a>
          </span>
        ))}
      </p>
    </details>
  );
});
