import { CircleCheck, ShieldAlert, TriangleAlert } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getAllocationChecks } from "@/services/asset.service";
import type { AllocationCheck, AllocationFix, AssetSummary } from "@/types/asset";

import { formatShareExact } from "./asset-format";

/** O que a linha diz do estado: sempre em palavras, a cor só reforça. */
function describeStatus({ kind, isOk }: AllocationCheck): string {
  if (isOk) return kind === "max" ? "Dentro do limite" : "Acima do mínimo";
  return kind === "max" ? "Acima do limite" : "Abaixo do mínimo";
}

/**
 * O que falta, em reais, de dois jeitos: sem mexer no que se tem (mover) ou só aportando. Nos limites por ativo vale
 * para o maior deles, que vem nomeado.
 */
function describeFix({ kind, offenders }: AllocationCheck, { move, contribute }: AllocationFix): string {
  if (kind === "min") {
    return `Para chegar lá: comprar ${formatCurrencyBRL(contribute)} aqui, ou trazer ${formatCurrencyBRL(move)} de outros investimentos.`;
  }
  const subject = offenders[0] ? `${offenders[0].ticker}: ` : "";
  return `${subject}aportar ${formatCurrencyBRL(contribute)} em outros investimentos, ou tirar ${formatCurrencyBRL(move)} daqui.`;
}

function LimitRow({ check }: { check: AllocationCheck }) {
  const { label, kind, limit, share, isOk, offenders, fix } = check;
  // A trilha vai até o dobro do limite (ou até onde a carteira chegou, se passou disso): o traço fica sempre à vista.
  const domain = Math.max(limit * 2, share * 1.05);
  const Icon = isOk ? CircleCheck : TriangleAlert;

  return (
    <li className="border-t border-line px-2 py-3">
      <div className="flex items-baseline gap-3">
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">{label}</span>
        <span className="money flex-none text-[15px] font-semibold text-ink">{formatShareExact(share)}</span>
        <span className="money w-20 flex-none text-right text-[12px] text-muted">
          {kind === "max" ? "máx." : "mín."} {formatShareExact(limit)}
        </span>
      </div>

      <div className="relative mt-2 h-4" aria-hidden>
        <span className="absolute inset-x-0 top-1 h-2 rounded-full bg-sunken" />
        <span
          className={cn("absolute top-1 left-0 h-2 min-w-1 rounded-full motion-size", isOk ? "bg-ink" : "bg-bad")}
          style={{ width: `${Math.min(share / domain, 1) * 100}%` }}
        />
        <span className="absolute inset-y-0 w-0.5 bg-faint" style={{ left: `${(limit / domain) * 100}%` }} />
      </div>

      <p className={cn("mt-1.5 flex items-start gap-1.5 text-[13px]", isOk ? "text-muted" : "text-bad")}>
        <Icon className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
        <span>
          {describeStatus(check)}
          {offenders.length > 0 && (
            <>
              {": "}
              {offenders.map((item) => `${item.ticker} ${formatShareExact(item.share)}`).join(", ")}
            </>
          )}
        </span>
      </p>
      {fix && <p className="mt-1 pl-5 text-[13px] text-muted">{describeFix(check, fix)}</p>}
    </li>
  );
}

/**
 * Os limites pessoais da carteira (teto de ações e de FIIs, piso de internacionais, teto por ativo e de cripto),
 * cada um com onde a carteira está hoje, sobre o patrimônio (ativos mais o guardado a CDI).
 */
export function AllocationLimits({ summary, savings }: { summary: AssetSummary; savings: number }) {
  const checks = getAllocationChecks(summary, savings);
  if (checks.length === 0) return null;
  const outside = checks.filter((check) => !check.isOk).length;

  return (
    <section aria-labelledby="allocation-title" className="mt-6">
      <h3 id="allocation-title" className="flex items-center gap-2.5 px-2 pb-2">
        <ShieldAlert className="h-4 w-4 flex-none text-muted" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-muted">Limites da carteira</span>
        <span className={cn("flex-none text-[13px] font-semibold", outside > 0 ? "text-bad" : "text-good")}>
          {outside === 0 ? "todos dentro" : outside === 1 ? "1 fora do limite" : `${outside} fora do limite`}
        </span>
      </h3>
      <ul>
        {checks.map((check) => (
          <LimitRow key={check.id} check={check} />
        ))}
      </ul>
    </section>
  );
}
