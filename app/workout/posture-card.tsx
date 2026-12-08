import { ChevronDown, PersonStanding, TriangleAlert } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { POSTURE_GROUPS, POSTURE_ROUTINE, type PostureGroup } from "@/lib/workout/posture";
import { cn } from "@/lib/utils";

/** Alongamentos e exercícios para a lordose lombar: texto fixo, nada é registrado aqui. */

function Group({ group }: { group: PostureGroup }) {
  return (
    <div className="min-w-0">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-[15px] font-semibold text-ink">{group.title}</h3>
        <p className="text-[13px] text-faint">{group.aside}</p>
      </div>
      <p className="mb-3 text-[13px] text-muted">{group.intro}</p>
      <div className="grid gap-2.5">
        {group.moves.map((move) => (
          <details
            key={move.key}
            className="group self-start rounded-[20px] border border-line px-[18px] py-3 open:bg-sunken"
          >
            <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-ink">{move.name}</span>
                <span className="money block text-[13px] text-muted">{move.dose}</span>
              </span>
              <ChevronDown
                className="h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="mt-3 space-y-2 text-[13.5px] text-muted">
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

export function PostureCard({ className }: { className?: string }) {
  return (
    <Card id="postura" className={cn("@container flex flex-col lg:h-[36rem]", className)}>
      <CardHeader
        variant="panel"
        icon={PersonStanding}
        title="Lordose"
        aside="alongar o que encurta · fortalecer o que segura a pelve"
      />

      <div className="scroll-pill lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3">
        <p className="mb-5 text-[13.5px] text-muted">{POSTURE_ROUTINE}</p>

        <div className="grid gap-6 @3xl:grid-cols-2 @3xl:gap-8">
          {POSTURE_GROUPS.map((group) => (
            <Group key={group.id} group={group} />
          ))}
        </div>
      </div>

      <p className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-bad/40 px-4 py-3.5 text-[13px] text-muted">
        <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-bad" aria-hidden />
        <span>
          <strong className="font-semibold text-bad">Confirme com seu fisioterapeuta.</strong> Com a escoliose, vale ele
          validar cada movimento (principalmente gato-camelo e prancha) antes de entrar. Dor, formigamento ou fraqueza
          nas pernas: pare e procure avaliação. Nada aqui constitui avaliação ou diagnóstico médico.
        </span>
      </p>
    </Card>
  );
}
