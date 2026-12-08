import Link from "next/link";
import { LifeBuoy } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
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

/** Quantos meses de gastos fixos o que está guardado sustenta: a reserva de emergência, sem cadastro de meta. */
export function ReserveCard({ reserve, className }: ReserveCardProps) {
  const { saved, assetsAtCost, fixedMonthly, savedMonths, withAssetsMonths, commitmentMonths, commitmentMonthly } = reserve;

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
          você registra o que guarda, e aqui aparece quantos meses de gastos fixos isso sustenta.
        </Empty>
      ) : savedMonths === null || withAssetsMonths === null ? (
        <Empty>Cadastre gastos fixos para medir quantos meses o que você guardou sustenta.</Empty>
      ) : (
        <ReserveBody
          saved={saved}
          assetsAtCost={assetsAtCost}
          fixedMonthly={fixedMonthly}
          savedMonths={savedMonths}
          withAssetsMonths={withAssetsMonths}
          commitmentMonths={commitmentMonths}
          commitmentMonthly={commitmentMonthly}
        />
      )}
    </Card>
  );
}

interface ReserveBodyProps {
  saved: number;
  assetsAtCost: number;
  fixedMonthly: number;
  savedMonths: number;
  withAssetsMonths: number;
  commitmentMonths: number | null;
  commitmentMonthly: number;
}

function ReserveBody({
  saved,
  assetsAtCost,
  fixedMonthly,
  savedMonths,
  withAssetsMonths,
  commitmentMonths,
  commitmentMonthly,
}: ReserveBodyProps) {
  // A régua vai até a última marca ou até o que há, com uma folga à direita.
  const domain = Math.max(MARKS[MARKS.length - 1] + 1, Math.ceil(withAssetsMonths) + 1);
  const assetsMonths = withAssetsMonths - savedMonths;

  return (
    <>
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">O guardado sustenta</p>
        <p className="display mt-0.5 text-[clamp(32px,3.4vw,44px)] leading-tight text-ink">
          {monthsFormat.format(savedMonths)}
          <span className="ml-2 text-[0.42em] font-medium tracking-normal text-muted">
            {monthsWord(savedMonths)} de gastos fixos
          </span>
        </p>
        <p className="mt-1 text-[13px] text-muted">
          Os fixos custam {formatCurrencyBRL(fixedMonthly)} por mês.
          {commitmentMonths !== null && commitmentMonthly > fixedMonthly && (
            <>
              {" "}
              Com as parcelas ({formatCurrencyBRL(commitmentMonthly)} por mês), {monthsFormat.format(commitmentMonths)}{" "}
              {monthsWord(commitmentMonths)}.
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
      <p className="mt-4 text-[12.5px] text-faint">
        As marcas de 3, 6 e 12 meses são só uma referência comum, não uma meta: com renda estável costuma-se falar em
        3 a 6 meses, e com renda variável, como a de quem ganha por hora, em 6 a 12. Ações e fundos oscilam e podem não
        estar disponíveis na hora de uma emergência: por isso o número principal conta só o guardado.
      </p>
    </>
  );
}
