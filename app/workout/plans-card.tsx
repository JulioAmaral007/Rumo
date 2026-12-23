"use client";

import { memo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { toast } from "sonner";

import { savePlanAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { SESSION_IDS, getSession, type SessionId } from "@/lib/workout/plan";
import * as planService from "@/services/workout-plan.service";
import type { WorkoutPlan } from "@/types/workout";

import { PlanColumn } from "./plan-column";

const REST = "rest";
const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const OPTIONS = [...SESSION_IDS.map((id) => ({ value: id, label: getSession(id).tab })), { value: REST, label: "Descanso" }];

async function save(plan: WorkoutPlan) {
  const result = await savePlanAction(plan);
  if (result.error) toast.error(result.error);
}

interface PlansCardProps {
  plan: WorkoutPlan;
  className?: string;
}

/** A semana e as fichas: a ficha de cada dia e o que há em cada uma. Cada mudança é gravada na hora. */
export const PlansCard = memo(function PlansCard({ plan, className }: PlansCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  function changeSets(session: SessionId, id: string, delta: number) {
    void save(planService.changeSets(plan, session, id, delta));
  }

  function remove(session: SessionId, id: string) {
    const name = planService.getExerciseName(plan, id) ?? "Exercício";
    void save(planService.removeExercise(plan, session, id));
    toast(`${name} saiu da ficha. O histórico continua.`, { action: { label: "Desfazer", onClick: () => void save(plan) } });
  }

  function add(session: SessionId, name: string): string | null {
    const result = planService.addExercise(plan, session, name, `${session}-x${Date.now().toString(36)}`);
    if ("error" in result) return result.error;
    void save(result.plan);
    return null;
  }

  return (
    <Card id="fichas" className={cn("@container flex flex-col gap-7", className)}>
      <CardTitle
        icon={ClipboardList}
        title="Suas fichas e a semana"
        subtitle="Escolha a ficha de cada dia. Mudar aqui muda o treino de hoje e as contas abaixo."
        aside={
          <Button variant="soft" aria-pressed={isEditing} onClick={() => setIsEditing(!isEditing)} className="min-h-[52px] px-6 text-[15px] font-bold">
            {isEditing ? "Pronto" : "Editar fichas"}
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4 @4xl:grid-cols-7">
        {WEEKDAYS.map((label, index) => (
          <div key={label} className="flex min-w-0 flex-col gap-2">
            <label htmlFor={`week-${index}`} className="text-[14px] font-semibold text-ink">
              {label}
            </label>
            <Select
              id={`week-${index}`}
              value={plan.week[index] ?? REST}
              options={OPTIONS}
              onChange={(value) =>
                void save(planService.setDaySession(plan, index, SESSION_IDS.find((id) => id === value) ?? null))
              }
              aria-label={`Ficha de ${label}`}
            />
          </div>
        ))}
      </div>
      <div className="grid gap-8 @lg:grid-cols-2 @4xl:grid-cols-4">
        {SESSION_IDS.map((session) => (
          <PlanColumn
            key={session}
            session={session}
            plan={plan}
            sheet={planService.getSheet(plan, session)}
            isEditing={isEditing}
            onChangeSets={changeSets}
            onRemove={remove}
            onAdd={add}
          />
        ))}
      </div>
    </Card>
  );
});
