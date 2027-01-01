import Link from "next/link";
import { ArrowRight, LifeBuoy } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { ceilToHundred, cn, formatCurrencyBRL } from "@/lib/utils";
import { getMonthsToSave } from "@/services/reserve-expense.service";
import type { Reserve } from "@/types/overview";

const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/**
 * As metas de referência: o que se costuma recomendar (3 a 6 meses com renda estável, 6 a 12 com renda variável, como
 * a de quem ganha por hora). Não são metas guardadas; a de agora é a primeira ainda não alcançada.
 */
const MARKS = [3, 6, 12];
const BLOCKS = 12;

interface ReserveCardProps {
  reserve: Reserve;
  className?: string;
}

const months = (value: number) => `${monthsFormat.format(value)} ${value >= 2 ? "meses" : "mês"}`;

/** Doze blocos, um por mês de gastos: os cheios já estão guardados e os contornados são a meta de agora. */
function Blocks({ saved, goal }: { saved: number; goal: number }) {
  return (
    <div
      role="img"
      aria-label={`${monthsFormat.format(saved)} de ${BLOCKS} meses guardados; a meta agora é ${goal} meses`}
      className="grid grid-cols-6 gap-1.5"
    >
      {Array.from({ length: BLOCKS }, (_, index) => (
        <span key={index} className={cn("flex h-11 overflow-hidden rounded-[10px] bg-track", index < goal && "border-2 border-good")}>
          <span className="motion-size bg-good" style={{ width: `${Math.min(1, Math.max(0, saved - index)) * 100}%` }} />
        </span>
      ))}
    </div>
  );
}

interface ReserveBodyProps {
  reserve: Reserve;
  /** Quantos meses o guardado cobre, pelos fixos mais as parcelas. */
  covered: number;
}

function ReserveBody({ reserve, covered }: ReserveBodyProps) {
  const { saved, commitmentMonthly: monthly, fixedMonthly, monthlyDeposit } = reserve;
  const goal = MARKS.find((mark) => covered < mark);
  // Os fixos também sobem para a centena seguinte, como o total: o arredondamento sozinho não vira "parcela".
  const hasInstallments = monthly > ceilToHundred(fixedMonthly);
  const goalAmount = monthly * (goal ?? MARKS[MARKS.length - 1]);
  const monthsToGoal = goal ? getMonthsToSave(goalAmount - saved, monthlyDeposit) : null;

  return (
    <>
      <div className="flex flex-col gap-2">
        <Blocks saved={covered} goal={goal ?? BLOCKS} />
        <p className="text-[13px] text-muted">
          Cada bloco é um mês de {hasInstallments ? "fixos e parcelas" : "gastos fixos"}
          {monthlyDeposit > 0 && ", sem o que você guarda"} ({formatCurrencyBRL(monthly)}). Os contornados são a meta de agora.
        </p>
        {/* Quanto é preciso ter guardado para cada meta. */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          {MARKS.map((mark) => (
            <li key={mark}>
              {mark} meses <span className="money font-semibold text-ink">{formatCurrencyBRL(monthly * mark)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-col gap-2.5 rounded-[20px] bg-sunken p-[18px]">
        <p className="text-[16px] font-bold tracking-[-0.02em] text-ink">
          {goal ? `Próxima meta: ${goal} meses` : `${BLOCKS} meses guardados: meta cumprida`}
        </p>
        <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-track">
          <div className="motion-size h-full rounded-full bg-good" style={{ width: `${Math.min(100, (saved / goalAmount) * 100)}%` }} />
        </div>
        <p className="text-[14px] text-muted">
          <strong className="money text-ink">{formatCurrencyBRL(saved)}</strong>
          {goal ? ` de ${formatCurrencyBRL(goalAmount)}.` : " guardados."}
          {monthsToGoal !== null &&
            ` Guardando ${formatCurrencyBRL(monthlyDeposit)} por mês, ${monthsToGoal === 1 ? "falta cerca de 1 mês" : `faltam uns ${monthsToGoal} meses`}.`}
        </p>
      </div>
    </>
  );
}

/**
 * Quantos meses do que sai todo mês (fixos mais as parcelas em andamento) o guardado sustenta: a mesma base do piso
 * da reserva na análise de investimentos, para o número ser o mesmo nos dois (pedido do dono, 2026-12-20). A divisão da sobra
 * usa a mesma base.
 */
export function ReserveCard({ reserve, className }: ReserveCardProps) {
  const { saved, assetsAtCost, fixedMonthly, commitmentMonths, commitmentWithAssetsMonths } = reserve;
  const covered = fixedMonthly > 0 && reserve.hasAnything ? commitmentMonths : null;
  // Quando as parcelas acabarem, sobram só os fixos: a mesma reserva passa a durar mais.
  const fixedOnly = fixedMonthly > 0 ? saved / ceilToHundred(fixedMonthly) : 0;
  const notes: string[] = [];
  if (covered !== null) {
    if (fixedOnly - covered >= 0.1) notes.push(`Só com os fixos, quando as parcelas acabarem, ${months(fixedOnly)}.`);
    if (assetsAtCost > 0 && commitmentWithAssetsMonths !== null) {
      notes.push(`Com os ativos pelo que custaram, ${months(commitmentWithAssetsMonths)}.`);
    }
  }

  return (
    <Card className={cn("flex flex-col gap-5", className)}>
      <CardTitle
        icon={LifeBuoy}
        title={covered === null ? "Reserva" : `A reserva segura ${months(covered)}`}
        subtitle={notes.join(" ") || undefined}
      />

      {covered !== null ? (
        <ReserveBody reserve={reserve} covered={covered} />
      ) : (
        <p className="text-[14px] text-muted">
          {reserve.hasAnything
            ? "Cadastre gastos fixos para medir quantos meses o que você guardou sustenta."
            : "Nada guardado ainda. Em Investimentos você registra o que guarda, e aqui aparece quantos meses de gastos isso sustenta."}
        </p>
      )}

      <Link href="/investments" className="flex min-h-11 items-center gap-2 self-start text-[14px] font-semibold text-ink hover:underline">
        Ver investimentos <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </Card>
  );
}
