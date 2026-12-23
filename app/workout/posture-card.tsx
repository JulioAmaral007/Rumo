"use client";

import { memo } from "react";
import { ChevronDown, PersonStanding, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { saveLogEntryAction } from "@/actions/workout.actions";
import { ToggleCheck } from "@/components/ui/toggle-check";
import { dayMonthLabel } from "@/lib/month";
import { POSTURE_GROUPS, POSTURE_ROUTINE, postureLogId, type PostureGroup } from "@/lib/workout/posture";
import type { Workout } from "@/types/workout";

import { CollapsibleCard } from "./collapsible-card";

/** Alongamentos e exercícios para a lordose lombar: texto fixo, com um "feito" do dia para cada grupo. */

interface GroupProps {
  group: PostureGroup;
  done: boolean;
  onToggle: (groupId: PostureGroup["id"], done: boolean) => void;
}

function Group({ group, done, onToggle }: GroupProps) {
  return (
    <div className="min-w-0">
      <div className="mb-2.5 flex items-center gap-3">
        <ToggleCheck checked={done} onClick={() => onToggle(group.id, !done)} aria-label={`${group.title}: feito`} />
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <h3 className="text-[14px] font-semibold text-ink">{group.title}</h3>
          <p className="text-[12.5px] text-faint">{group.aside}</p>
        </div>
      </div>
      <p className="mb-3 text-[12.5px] text-muted">{group.intro}</p>
      <div className="grid gap-2.5">
        {group.moves.map((move) => (
          <details
            key={move.key}
            className="group self-start rounded-[20px] border border-line px-[18px] py-3 open:bg-sunken"
          >
            <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-ink">{move.name}</span>
                <span className="money block text-[12.5px] text-muted">{move.dose}</span>
              </span>
              <ChevronDown
                className="h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="mt-3 space-y-2 text-[13px] text-muted">
              <p>{move.how}</p>
              <p>
                <strong className="font-semibold text-ink">Atenção:</strong> {move.cue}
              </p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

/** Uma "repetição" sem carga é o "feito"; sem nada, o registro do dia some. */
async function toggleGroup(groupId: PostureGroup["id"], date: string, done: boolean) {
  const sets = done ? [{ kg: null, reps: 1 }] : [];
  const result = await saveLogEntryAction({ exercise: postureLogId(groupId), date, sets, note: null });
  if (result.error) toast.error(result.error);
}

interface PostureCardProps {
  logs: Workout["logs"];
  /** O dia que se está marcando: hoje, ou o dia já passado escolhido na semana. */
  date: string;
  today: string;
  className?: string;
}

export const PostureCard = memo(function PostureCard({ logs, date, today, className }: PostureCardProps) {
  const handleToggle = (groupId: PostureGroup["id"], done: boolean) => void toggleGroup(groupId, date, done);

  return (
    <CollapsibleCard
      id="postura"
      className={className}
      icon={PersonStanding}
      title="Lordose"
      aside="alongar o que encurta · fortalecer o que segura a pelve"
      footer={
        <p className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-bad/40 px-4 py-3.5 text-[12.5px] text-muted">
          <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-bad" aria-hidden />
          <span>
            <strong className="font-semibold text-bad">Confirme com seu fisioterapeuta.</strong> Com a escoliose, vale
            ele validar cada movimento (principalmente gato-camelo e prancha) antes de entrar. Dor, formigamento ou
            fraqueza nas pernas: pare e procure avaliação. Nada aqui constitui avaliação ou diagnóstico médico.
          </span>
        </p>
      }
    >
      <p className="mb-2 text-[13px] text-muted">{POSTURE_ROUTINE}</p>
      <p className="mb-5 text-[13px] font-semibold text-ink">
        {date === today ? "Marque o que fez hoje." : `Marcando o dia ${dayMonthLabel(date)}, o escolhido na semana.`}
      </p>

      <div className="grid gap-6 @3xl:grid-cols-2 @3xl:gap-8">
        {POSTURE_GROUPS.map((group) => (
          <Group
            key={group.id}
            group={group}
            done={logs[postureLogId(group.id)]?.[date] !== undefined}
            onToggle={handleToggle}
          />
        ))}
      </div>
    </CollapsibleCard>
  );
});
