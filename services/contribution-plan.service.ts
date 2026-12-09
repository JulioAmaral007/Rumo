/**
 * Onde pôr o próximo aporte: a ordem é a da necessidade (reserva até o piso, internacionais até o piso) e o resto vai
 * para onde ainda há folga nos tetos. Corrigir a carteira aportando, em vez de vender, não gera imposto. Regra prática
 * sobre os limites do dono: não olha preço, qualidade nem momento do ativo.
 */
import { round2 } from "@/lib/utils";
import type { AllocationCheck, AssetClass, AssetSummary } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";
import type { ContributionPlan, ContributionStep } from "@/types/portfolio-analysis";

import { ALLOCATION_LIMITS } from "./asset.service";

/** Sem histórico de aportes, a conta usa esta quantia: o card diz que é uma referência. */
export const REFERENCE_AMOUNT = 1000;

const ceilCents = (value: number) => Math.ceil(value * 100 - 1e-6) / 100;

/** Os tetos de classe que a sobra pode encher, com o teto por ativo da classe. */
const ROOM_CLASSES = [
  { id: "stock", assetClass: "stock", singleLimit: ALLOCATION_LIMITS.singleStock },
  { id: "fii", assetClass: "fii", singleLimit: ALLOCATION_LIMITS.singleFii },
] as const satisfies readonly { id: AllocationCheck["id"]; assetClass: AssetClass; singleLimit: number }[];

interface PlanInput {
  summary: AssetSummary;
  /** O guardado a CDI de hoje: entra na base das fatias. */
  savings: number;
  limits: AllocationCheck[];
  reserveCheck: ReserveCheck | null;
  /** O aporte médio por mês; 0 sem histórico. */
  average: number;
}

/** `null` sem ativos: os limites não medem nada. */
export function getContributionPlan({ summary, savings, limits, reserveCheck, average }: PlanInput): ContributionPlan | null {
  if (summary.value <= 0 || limits.length === 0) return null;

  const isReference = average <= 0;
  const amount = isReference ? REFERENCE_AMOUNT : average;
  const startBase = summary.value + Math.max(savings, 0);
  let base = startBase;
  let remaining = amount;
  const steps: ContributionStep[] = [];

  /** Entrega até `wanted` do que sobra; o que entra aumenta a base das fatias. */
  const give = (step: Omit<ContributionStep, "amount">, wanted: number) => {
    const value = round2(Math.min(remaining, wanted));
    if (value <= 0) return;
    steps.push({ ...step, amount: value });
    remaining = round2(remaining - value);
    base += value;
  };

  if (reserveCheck && !reserveCheck.isOk) {
    give(
      {
        id: "reserve",
        label: "Reserva de emergência",
        ticker: null,
        spreadOver: 1,
        reason: { type: "reserve", missing: reserveCheck.missing },
      },
      reserveCheck.missing
    );
  }

  const international = limits.find((check) => check.id === "international");
  if (international && !international.isOk) {
    // Comprar `X` de internacionais leva (valor + X) / (base + X) até o piso.
    const gap = (international.limit * base - international.share * startBase) / (1 - international.limit);
    give(
      {
        id: "international",
        label: international.label,
        ticker: null,
        spreadOver: 1,
        reason: { type: "international", share: international.share, limit: international.limit },
      },
      ceilCents(gap)
    );
  }

  // O resto divide-se entre as classes com folga, na proporção dela: despejar tudo numa só concentraria.
  const finalBase = base + remaining;
  const candidates = ROOM_CLASSES.flatMap(({ id, assetClass, singleLimit }) => {
    const check = limits.find((item) => item.id === id);
    // Quem já passou do teto não recebe mais: o aporte vai para outro lugar e a fatia cai por diluição.
    if (!check || !check.isOk) return [];
    const room = check.limit * finalBase - check.share * startBase;
    if (room <= 0) return [];
    // Em qual ativo da classe ainda cabe: o de maior folga no teto por ativo.
    const ticker =
      summary.groups
        .flatMap((group) => group.positions)
        .filter((position) => position.asset.assetClass === assetClass)
        .map((position) => ({ ticker: position.asset.ticker, room: singleLimit * finalBase - position.value }))
        .filter((item) => item.room > 0)
        .sort((a, b) => b.room - a.room)[0]?.ticker ?? null;
    return [{ id, label: check.label, ticker, room, share: check.share, limit: check.limit, singleLimit }];
  });

  const totalRoom = candidates.reduce((sum, item) => sum + item.room, 0);
  const toSplit = remaining;
  for (const item of candidates) {
    const wanted = Math.min(item.room, (toSplit * item.room) / totalRoom);
    // Um ativo sozinho não passa do teto por ativo: valores maiores pedem mais de um.
    const spreadOver = Math.max(1, Math.ceil((Math.min(wanted, remaining) / (item.singleLimit * finalBase)) - 1e-9));
    give(
      {
        id: item.id,
        label: item.label,
        ticker: item.ticker,
        spreadOver,
        reason: { type: "room", share: item.share, limit: item.limit },
      },
      wanted
    );
  }

  // O que nenhum teto absorve fica onde não há teto.
  give({ id: "no-cap", label: "Reserva ou Tesouro", ticker: null, spreadOver: 1, reason: { type: "no-cap" } }, remaining);

  const breaches = limits.flatMap((check) =>
    !check.isOk && check.fix
      ? [{ label: check.label, contribute: check.fix.contribute, months: Math.ceil(check.fix.contribute / amount) }]
      : []
  );

  return { amount, isReference, steps, breaches };
}
