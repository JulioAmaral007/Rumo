/**
 * O próximo aporte que resolve os limites da carteira de uma vez. Cada limite fora pede um valor (`fix.contribute`);
 * como aportar em uma classe sem teto dilui todas as outras, o maior dos valores resolve todos. Os limites não são
 * motivo para vender (pedido do dono, 2026-12-10), então só se fala em aportar. O valor mostrado é o que o mês separa
 * para investir no card da sobra (pedido do dono, 2026-12-17). Calculado, nunca guardado.
 */
import type { AllocationCheck } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

export interface ContributionFix {
  id: string;
  /** Quem pede: a classe, ou o ativo que passou do teto por ativo. */
  name: string;
  amount: number;
}

export interface ContributionPlan {
  /** O aporte do mês: a fatia de investir da sobra. Sem ela, o que os limites pedem. */
  amount: number;
  /** O aporte que cumpre todos os limites de fatia: o do limite mais exigente. */
  needed: number;
  /** A fatia de investir da sobra; 0 quando o mês não separa nada e `null` sem salário conhecido. */
  budget: number | null;
  /** Quantos limites o aporte do mês já cumpre. */
  resolved: number;
  /** Meses nesse ritmo até cumprir todos; `null` quando um aporte basta ou não há o que aportar. */
  months: number | null;
  /** O limite mais exigente, que define o valor. */
  driver: string;
  /** `international`: o aporte tem que ir para internacionais; `free`: qualquer destino sem teto serve. */
  destination: "international" | "free";
  /** Do menor para o maior pedido. */
  fixes: ContributionFix[];
  /** Quantos alertas há no total (a reserva conta, mas fica à parte do aporte). */
  alerts: number;
  /** A reserva abaixo do piso: o aporte em fatias não a resolve. */
  reserve: { missing: number; floorMonths: number } | null;
}

/** `null` quando nenhum limite de fatia está fora. */
export function getContributionPlan(
  checks: AllocationCheck[],
  reserveCheck: ReserveCheck | null,
  budget: number | null,
): ContributionPlan | null {
  const fixes = checks
    .filter((check) => !check.isOk && check.fix !== null)
    .map<ContributionFix>((check) => ({
      id: check.id,
      name: check.offenders[0]?.ticker ?? check.label,
      amount: check.fix?.contribute ?? 0,
    }))
    .sort((a, b) => a.amount - b.amount);
  if (fixes.length === 0) return null;

  const needsInternational = checks.some(
    (check) => !check.isOk && (check.kind === "min" || check.fix?.reserveBreaksFloor),
  );
  const driver = fixes[fixes.length - 1];
  const reserve = reserveCheck && !reserveCheck.isOk ? reserveCheck : null;

  const available = budget !== null && budget > 0 ? budget : null;
  const resolved = available === null ? fixes.length : fixes.filter((fix) => fix.amount <= available).length;

  return {
    amount: available ?? driver.amount,
    needed: driver.amount,
    budget,
    resolved,
    months: available !== null && available < driver.amount ? Math.ceil(driver.amount / available) : null,
    driver: driver.name,
    destination: needsInternational ? "international" : "free",
    fixes,
    alerts: fixes.length + (reserve ? 1 : 0),
    reserve: reserve ? { missing: reserve.missing, floorMonths: reserve.floorMonths } : null,
  };
}

export interface ContributionEffect {
  id: string;
  name: string;
  kind: "max" | "min";
  /** A fatia antes e depois do aporte. */
  before: number;
  after: number;
  /** O aporte do mês já põe o limite no lugar. */
  isResolved: boolean;
}

/**
 * O que o aporte muda em cada limite fora, sem vender nada: aportar em outro lugar dilui os tetos; no destino
 * internacional, o valor também sobe o piso. `base` é o patrimônio de hoje (ativos mais o guardado). O menor pedido
 * vem primeiro, com o piso dos internacionais na frente quando o aporte vai para eles.
 */
export function getContributionEffects(
  checks: AllocationCheck[],
  plan: Pick<ContributionPlan, "amount" | "destination">,
  base: number,
): ContributionEffect[] {
  if (base <= 0 || plan.amount <= 0) return [];
  const after = base + plan.amount;
  return checks
    .filter((check) => !check.isOk && check.fix !== null)
    .map<ContributionEffect>((check) => {
      const added = check.kind === "min" && plan.destination === "international" ? plan.amount : 0;
      return {
        id: check.id,
        name: check.offenders.length === 1 ? check.offenders[0].ticker : check.label,
        kind: check.kind,
        before: check.share,
        after: (check.share * base + added) / after,
        isResolved: (check.fix?.contribute ?? 0) <= plan.amount,
      };
    })
    .sort((a, b) => Number(b.kind === "min") - Number(a.kind === "min"));
}
