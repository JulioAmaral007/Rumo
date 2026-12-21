import Link from "next/link";
import { LifeBuoy } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { ceilToHundred, cn, formatCurrencyBRL } from "@/lib/utils";
import type { Reserve } from "@/types/overview";

import { LegendItem } from "./month-ruler";

const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/**
 * Marcas de referência da régua: o que se costuma recomendar (3 a 6 meses com renda estável, 6 a 12 com renda
 * variável, como a de quem ganha por hora). Não são metas guardadas.
 */
const MARKS = [3, 6, 12];

interface ReserveCardProps {
  reserve: Reserve;
  className?: string;
}

const monthsWord = (value: number) => (value >= 2 ? "meses" : "mês");

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
      <p className="max-w-sm text-[13px] text-muted">{children}</p>
    </div>
  );
}

/**
 * Quantos meses do que sai todo mês (fixos mais as parcelas em andamento) o guardado sustenta: a mesma base do piso
 * da reserva em "Limites", para o número ser igual nas duas páginas (pedido do dono, 2026-12-20). A divisão da sobra
 * continua usando só os fixos, por baixo.
 */
export function ReserveCard({ reserve, className }: ReserveCardProps) {
  const { saved, assetsAtCost, fixedMonthly, commitmentMonthly, commitmentMonths, commitmentWithAssetsMonths } = reserve;

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader
        variant="panel"
        icon={LifeBuoy}
        title="Reserva"
        aside={
          <Link href="/investments" className="font-medium text-ink underline-offset-2 hover:underline">
            Ver investimentos
          </Link>
        }
      />

      {!reserve.hasAnything ? (
        <Empty>
          Nada guardado ainda. Em <Link href="/investments" className="font-medium text-ink underline">Investimentos</Link>{" "}
          você registra o que guarda, e aqui aparece quantos meses de gastos isso sustenta.
        </Empty>
      ) : fixedMonthly <= 0 || commitmentMonths === null || commitmentWithAssetsMonths === null ? (
        <Empty>Cadastre gastos fixos para medir quantos meses o que você guardou sustenta.</Empty>
      ) : (
        <ReserveBody
          saved={saved}
          assetsAtCost={assetsAtCost}
          fixedMonthly={fixedMonthly}
          monthly={commitmentMonthly}
          savedMonths={commitmentMonths}
          withAssetsMonths={commitmentWithAssetsMonths}
        />
      )}
    </Card>
  );
}

interface ReserveBodyProps {
  saved: number;
  assetsAtCost: number;
  fixedMonthly: number;
  /** O que sai num mês: fixos mais parcelas. */
  monthly: number;
  savedMonths: number;
  withAssetsMonths: number;
}

function ReserveBody({ saved, assetsAtCost, fixedMonthly, monthly, savedMonths, withAssetsMonths }: ReserveBodyProps) {
  // A régua vai até a última marca ou até o que há, com uma folga à direita.
  const domain = Math.max(MARKS[MARKS.length - 1] + 1, Math.ceil(withAssetsMonths) + 1);
  const assetsMonths = withAssetsMonths - savedMonths;
  // Os fixos também sobem para a centena seguinte, como o total: o arredondamento sozinho não vira "parcela".
  const roundedFixed = ceilToHundred(fixedMonthly);
  const hasInstallments = monthly > roundedFixed;
  // Quando as parcelas acabarem, sobram só os fixos: a mesma reserva passa a durar mais.
  const fixedOnlyMonths = saved / roundedFixed;

  return (
    <>
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">O guardado sustenta</p>
        <p className="display mt-0.5 text-[clamp(32px,3.4vw,44px)] leading-tight text-ink">
          {monthsFormat.format(savedMonths)}
          <span className="ml-2 text-[0.42em] font-medium tracking-normal text-muted">
            {monthsWord(savedMonths)} de {hasInstallments ? "fixos e parcelas" : "gastos fixos"}
          </span>
        </p>
        <p className="mt-1 text-[13px] text-muted">
          {hasInstallments ? "Fixos e parcelas custam" : "Os fixos custam"} {formatCurrencyBRL(monthly)} por mês.
          {hasInstallments && (
            <>
              {" "}
              Quando as parcelas acabarem, a mesma reserva cobre {monthsFormat.format(fixedOnlyMonths)}{" "}
              {monthsWord(fixedOnlyMonths)}.
            </>
          )}
        </p>
      </div>

      <div className="mt-6" aria-hidden>
        <div className="relative">
          <div className="flex h-9 gap-[3px] overflow-hidden rounded-[12px] bg-sunken">
            <span
              className="rounded-[4px] rounded-l-[12px] bg-slice-rest motion-size"
              style={{ width: `${(savedMonths / domain) * 100}%` }}
            />
            {assetsAtCost > 0 && (
              <span className="rounded-[4px] bg-slice-1 motion-size" style={{ width: `${(assetsMonths / domain) * 100}%` }} />
            )}
          </div>
          {MARKS.map((mark) => (
            <span
              key={mark}
              className="absolute -inset-y-1 w-px bg-ink/50"
              style={{ left: `${(mark / domain) * 100}%` }}
            />
          ))}
        </div>
        <div className="relative mt-1.5 h-4 text-[11px] text-faint">
          {MARKS.map((mark) => (
            <span key={mark} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(mark / domain) * 100}%` }}>
              {mark} meses
            </span>
          ))}
        </div>
      </div>

      {/* Quanto é preciso ter guardado para cada marca da régua. */}
      <ul className="mt-4 flex flex-col divide-y divide-line text-[14px]">
        {MARKS.map((mark) => (
          <li key={mark} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className="text-muted">{mark} meses</span>
            <span className="money font-semibold text-ink">{formatCurrencyBRL(monthly * mark)}</span>
          </li>
        ))}
      </ul>

      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <LegendItem dot="bg-slice-rest" label="Guardado" value={formatCurrencyBRL(saved)} note="rende o CDI, estimado" />
        {assetsAtCost > 0 && (
          <LegendItem
            dot="bg-slice-1"
            label="Ativos"
            value={formatCurrencyBRL(assetsAtCost)}
            note={`pelo que custaram: com eles, ${monthsFormat.format(withAssetsMonths)} ${monthsWord(withAssetsMonths)}`}
          />
        )}
      </ul>
    </>
  );
}
