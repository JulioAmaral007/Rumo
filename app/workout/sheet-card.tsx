import { memo } from "react";
import { ChevronDown, Dumbbell } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { cn } from "@/lib/utils";
import { getSession, type SessionId } from "@/lib/workout/plan";

import { SHEET_COLUMNS, SheetRow, type SheetLine } from "./sheet-row";

interface SheetCardProps {
  session: SessionId;
  lines: readonly SheetLine[];
  /** As séries feitas e as previstas na ficha toda. */
  done: number;
  planned: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

/** A ficha na tela, a mesma do mapa: por exercício, o que se fez da última vez, a carga de agora e as séries. */
export const SheetCard = memo(function SheetCard({
  session,
  lines,
  done,
  planned,
  selectedId,
  onSelect,
  className,
}: SheetCardProps) {
  const { tab, warmup, aside } = getSession(session);

  return (
    <Card className={cn("@container flex flex-col gap-4", className)}>
      <CardTitle
        icon={Dumbbell}
        title={`Exercícios de ${tab.toLowerCase()}`}
        subtitle="Cada parada do mapa é um exercício e cada ponto claro é uma série: anote e a seta anda."
        aside={
          <p className="text-[15px] font-bold text-ink">
            {done} de {planned} séries
          </p>
        }
      />

      {/* Na linha de duas colunas a altura é fixa: a ficha comprida rola por dentro. */}
      <div className="scroll-pill -mx-3.5 flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <div aria-hidden className={cn(SHEET_COLUMNS, "pb-1.5 text-[13px] text-muted")}>
          <span>Exercício</span>
          <span className="hidden @xl:block">Última vez</span>
          <span className="text-right">Carga hoje</span>
          <span className="hidden @xl:block">Séries</span>
        </div>
        {/* As linhas dividem a altura do card até um limite: com seis exercícios não sobra um vazio embaixo. */}
        <ul className="flex flex-col lg:flex-1">
          {lines.map((line) => (
            <SheetRow key={line.exercise.id} line={line} isSelected={line.exercise.id === selectedId} onSelect={onSelect} />
          ))}
        </ul>
      </div>

      {(warmup || aside) && (
        <details className="group mt-auto border-t border-line pt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
            Antes de começar esta ficha
            <ChevronDown className="h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-2 pb-1 text-[13px] text-muted">
            {warmup && <p>{warmup}</p>}
            {aside && (
              <>
                <p className={cn("font-semibold", aside.tone === "caution" ? "text-bad" : "text-ink")}>{aside.title}</p>
                {aside.paragraphs.map((paragraph) => (
                  <p key={paragraph.text}>
                    {paragraph.lead && <strong className="font-semibold text-ink">{paragraph.lead} </strong>}
                    {paragraph.text}
                  </p>
                ))}
                {aside.list.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5">
                    {aside.list.map((item) => (
                      <li key={item.text}>
                        {item.text} <span className="text-faint">· {item.hint}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </details>
      )}
    </Card>
  );
});
