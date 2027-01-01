import { memo, useMemo } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { SESSION_IDS, getSession, type SessionId } from "@/lib/workout/plan";

interface SheetTabsProps {
  session: SessionId;
  /** A ficha que cai hoje, para marcar a aba. */
  todaySession: SessionId | null;
  onChange: (session: SessionId) => void;
}

/** As quatro fichas, sobre o mapa: trocar de ficha troca o parque. */
export const SheetTabs = memo(function SheetTabs({ session, todaySession, onChange }: SheetTabsProps) {
  const tabs = useMemo(
    () =>
      SESSION_IDS.map((id) => ({
        value: id,
        label: (
          <span className="flex flex-col items-center leading-tight sm:flex-row sm:items-baseline sm:gap-1.5 sm:text-[15px]">
            {getSession(id).tab}
            {id === todaySession && <span className="text-[11px] font-medium">hoje</span>}
          </span>
        ),
      })),
    [todaySession]
  );

  return (
    <div className="w-full rounded-[27px] shadow-float sm:w-[28rem]">
      <SegmentedControl compact onPage options={tabs} value={session} onChange={onChange} aria-label="Escolher ficha" />
    </div>
  );
});
