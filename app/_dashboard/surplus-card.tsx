import Link from "next/link";
import { PiggyBank } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { RESERVE_TARGET_MONTHS, SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";
import type { SurplusBucket, SurplusPlan } from "@/types/overview";

interface SurplusCardProps {
  plan: SurplusPlan;
  className?: string;
}

const BUCKETS: Record<SurplusBucket, { color: string; hint: React.ReactNode }> = {
  reserve: {
    color: "bg-slice-1",
    hint: "Onde dá para sacar no mesmo dia: Tesouro Selic ou CDB de liquidez diária.",
  },
  invest: {
    color: "bg-slice-2",
    hint: (
      <>
        O que não vai fazer falta por anos. Veja os{" "}
        <Link href="/investments" className="font-medium text-ink underline underline-offset-2">
          limites da carteira
        </Link>
        .
      </>
    ),
  },
  buffer: {
    color: "bg-slice-6",
    hint: "Feriado, férias, doença, IPVA, IPTU, presentes ou viagem. Guarde separado da reserva.",
  },
  free: { color: "bg-slice-3", hint: "Para gastar com o que quiser, sem culpa." },
};

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** Por que a divisão é essa: a fase da reserva e quanto falta para a próxima meta. */
function ReserveNote({ plan }: { plan: SurplusPlan }) {
  const { stage, reserveGoal, monthsToGoal, saved } = plan;

  if (reserveGoal === null) {
    return <p>Cadastre os gastos fixos para a sugestão se ajustar à sua reserva.</p>;
  }

  return (
    <>
      <p className="font-medium text-ink">
        {stage === "ready"
          ? `${RESERVE_TARGET_MONTHS} meses completos: dá para investir mais e aproveitar mais.`
          : `Foco: completar ${reserveGoal.months} meses de reserva.`}
      </p>
      {reserveGoal.isReached ? (
        <p>
          Guardado: <Money value={saved} />, {reserveGoal.months} meses de fixos ou mais.
        </p>
      ) : (
        <p>
          Guardado: <Money value={saved} /> de <Money value={reserveGoal.amount} /> ({reserveGoal.months} meses de fixos)
          {monthsToGoal !== null && (
            <>
              . Nesse ritmo, faltam {monthsToGoal} {monthsToGoal === 1 ? "mês" : "meses"}
            </>
          )}
          .
        </p>
      )}
    </>
  );
}

/** Sem sobra não há o que dividir: o que fazer para atravessar o mês. */
function Shortfall({ plan }: { plan: SurplusPlan }) {
  const { surplus, hoursToCover, saved, isClosed } = plan;

  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 text-[13.5px] text-muted">
      {hoursToCover !== null && <li>Cerca de {hoursToCover}h a mais de trabalho cobrem a diferença.</li>}
      {!isClosed && <li>Adie o que for avulso e não abra parcela nova.</li>}
      {surplus < 0 && saved > 0 && (
        <li>
          Se precisar, use o guardado (<Money value={saved} />): é para isso que ele serve, e sai mais barato que o
          rotativo do cartão.
        </li>
      )}
      {surplus < 0 && <li>Evite o rotativo do cartão e o cheque especial, que estão entre os juros mais caros.</li>}
    </ul>
  );
}

function Shares({ plan }: { plan: SurplusPlan }) {
  const shares = plan.shares.filter((share) => share.amount > 0);

  return (
    <>
      <div className="flex h-9 gap-[3px] overflow-hidden rounded-[12px]" aria-hidden>
        {shares.map((share) => (
          <span
            key={share.bucket}
            className={cn("min-w-1.5 basis-0 rounded-[5px] motion-size", BUCKETS[share.bucket].color)}
            style={{ flexGrow: share.amount }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-col divide-y divide-line">
        {shares.map((share) => {
          const { color, hint } = BUCKETS[share.bucket];
          const label = SURPLUS_BUCKET_LABELS[share.bucket];
          return (
            <li key={share.bucket} className="grid grid-cols-[10px_minmax(0,1fr)_auto] gap-x-2.5 py-2.5">
              <span className={cn("mt-1.5 h-2.5 w-2.5 rounded-[3px]", color)} aria-hidden />
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-ink">{label}</span>
                <span className="block text-[12.5px] text-muted">{hint}</span>
              </span>
              <span className="text-right">
                <span className="money block text-[14px] font-semibold text-ink">{formatCurrencyBRL(share.amount)}</span>
                <span className="block text-[12px] text-muted">{share.percent}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** O que fazer com o que sobra no mês: uma divisão sugerida, que muda com a reserva e com os meses seguintes. */
export function SurplusCard({ plan, className }: SurplusCardProps) {
  const { month, surplus, isClosed, isForecast, secured, held, heldFor, divisible } = plan;
  const label = surplus < 0 ? "Vai faltar" : "Vai sobrar";

  return (
    // Ao lado da reserva (não mais dos próximos meses), a altura é a do próprio conteúdo: sem mínimo nem `contain`.
    <Card className={cn("@container flex flex-col", className)}>
      <CardHeader variant="panel" icon={PiggyBank} title="O que fazer com a sobra" aside={`de ${monthName(month)}`} />

      <div className="scroll-pill lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3">
        <div className="grid gap-5 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @3xl:gap-8">
          <div className="flex flex-col gap-1.5 self-start rounded-[20px] bg-sunken px-[18px] py-4 text-[13px] text-muted">
            {/* Num mês fechado, o card "Fechamento" já mostra o que sobrou ou faltou em destaque: aqui não se repete. */}
            {isClosed ? (
              <p className="text-[14px] font-medium text-ink">
                {surplus > 0
                  ? `A divisão do que sobrou em ${monthName(month)}, como está no fechamento.`
                  : `Nada sobrou em ${monthName(month)} para dividir.`}
              </p>
            ) : (
              <>
                <p>{label}</p>
                <p
                  className={cn("display text-[clamp(32px,3.4vw,44px)] leading-tight", surplus < 0 ? "text-bad" : "text-ink")}
                >
                  <BigMoney value={Math.abs(surplus)} />
                </p>
              </>
            )}
            {surplus > 0 && <ReserveNote plan={plan} />}
            {isForecast && secured !== null && surplus > 0 && (
              <p>
                Ainda é previsão.{" "}
                {secured > 0 ? (
                  <>
                    Com o que já entrou, <Money value={secured} /> já é sobra.
                  </>
                ) : (
                  "O que já entrou ainda não passou das contas: divida quando o dinheiro chegar."
                )}
              </p>
            )}
          </div>

          <div className="min-w-0">
            {surplus <= 0 ? (
              <>
                {surplus === 0 && <p className="mb-3 text-[13.5px] text-muted">Não sobra nada para dividir.</p>}
                <Shortfall plan={plan} />
              </>
            ) : (
              <>
                {held > 0 && heldFor !== null && (
                  <p className="mb-3 rounded-[14px] border border-line px-4 py-3 text-[13.5px] text-muted">
                    <span className="font-semibold text-ink">Antes de dividir:</span> separe <Money value={held} /> para{" "}
                    {monthName(heldFor)}, que não fecha só com o salário dele.
                    {divisible > 0 && (
                      <>
                        {" "}
                        Sobram <Money value={divisible} />.
                      </>
                    )}
                  </p>
                )}
                <Shares plan={plan} />
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-[12.5px] text-faint">
          É uma sugestão de regras práticas, não uma recomendação de investimento. Mercado, transporte e o que mais não
          estiver lançado aqui saem antes da divisão. Dívida no rotativo ou no cheque especial vem antes de tudo isso;
          parcela sem juros não precisa ser adiantada.
        </p>
      </div>
    </Card>
  );
}
