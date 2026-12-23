import { memo, useMemo } from "react";
import { ChevronDown, Dumbbell } from "lucide-react";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import { SESSION_IDS, getSession, type SessionId } from "@/lib/workout/plan";

import { SHEET_COLUMNS, SheetRow, type SheetLine } from "./sheet-row";

interface SheetCardProps {
  /** "Treino de hoje", "Ficha" ou o dia que se está anotando. */
  eyebrow: string;
  session: SessionId;
  /** A ficha que cai hoje, para marcar a aba. */
  todaySession: SessionId | null;
  onSessionChange: (session: SessionId) => void;
  lines: readonly SheetLine[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

/** A ficha na tela: as séries já feitas e, por exercício, o que se fez da última vez e a carga de agora. */
export const SheetCard = memo(function SheetCard({
  eyebrow,
  session,
  todaySession,
  onSessionChange,
  lines,
  selectedId,
  onSelect,
  className,
}: SheetCardProps) {
  const { tab, warmup, aside } = getSession(session);
  const planned = lines.reduce((sum, line) => sum + line.exercise.sets, 0);
  const done = lines.reduce((sum, line) => sum + Math.min(line.entry?.sets.length ?? 0, line.exercise.sets), 0);
  const tabs = useMemo(
    () =>
      SESSION_IDS.map((id) => ({
        value: id,
        label: (
          <span className="flex flex-col items-center leading-tight sm:flex-row sm:items-baseline sm:gap-1.5 @xl:text-[15px]">
            {getSession(id).tab}
            {id === todaySession && <span className="text-[11px] font-medium">hoje</span>}
          </span>
        ),
      })),
    [todaySession]
  );

  return (
    <Card className={cn("@container flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <p className="text-[15px] font-medium text-muted sm:text-[15px]">{eyebrow}</p>
          <h2 className="display flex items-center gap-3 text-[clamp(36px,6.4vw,56px)] leading-[0.95] tracking-[-0.05em] text-ink">
            <Dumbbell className="h-[0.6em] w-[0.6em] flex-none" strokeWidth={2} aria-hidden />
            {tab}
          </h2>
        </div>
        <div className="w-full @xl:w-[27rem]">
          <SegmentedControl compact options={tabs} value={session} onChange={onSessionChange} aria-label="Escolher ficha" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-track">
          <div className="motion-size h-full bg-good" style={{ width: `${planned ? (done / planned) * 100 : 0}%` }} />
        </div>
        <p className="text-[15px] font-bold text-ink">
          {done} de {planned} séries
        </p>
      </div>

      {/* Na linha de duas colunas a altura é fixa: a ficha comprida rola por dentro. */}
      <div className="scroll-pill -mx-3.5 flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <div aria-hidden className={cn(SHEET_COLUMNS, "pb-1.5 text-[13px] text-muted")}>
          <span>Exercício</span>
          <span className="hidden @xl:block">Última vez</span>
          <span className="text-right">Carga hoje</span>
          <span className="hidden @xl:block">Séries</span>
        </div>
        <ul className="flex flex-col">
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
