import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetClass, AssetSummary } from "@/types/asset";

import { LegendItem, legendClass } from "../_dashboard/month-ruler";
import { CLASS_INFO, formatChange, formatShare } from "./asset-format";

/** O nome que cabe dentro de um pedaço da régua, e a cor do texto sobre ele. */
const SEGMENT: Record<AssetClass, { name: string; text: string }> = {
  stock: { name: "Ações", text: "text-on-slice-1" },
  fii: { name: "FIIs", text: "text-on-lime" },
  etf: { name: "ETFs", text: "text-on-lime" },
  treasury: { name: "Tesouro", text: "text-on-lime" },
  crypto: { name: "Cripto", text: "text-on-lime" },
  international: { name: "Exterior", text: "text-on-lime" },
};

interface WealthRulerProps {
  assets: AssetSummary;
  savings: number;
}

/**
 * O que os ativos custaram contra o que valem, na escala da régua: o ganho continua a barra em verde-limão; na
 * perda, o pedaço que sumiu fica hachurado em âmbar. O traço marca o que foi pago.
 */
function GainTrack({ assets, savings, scale }: WealthRulerProps & { scale: number }) {
  const { invested, value, gain } = assets;
  const toPercent = (amount: number) => (amount / scale) * 100;
  const paid = savings + invested;
  const now = savings + value;
  const isDown = gain < 0;

  return (
    <div className="@container mt-7">
      <p className="eyebrow">O que você pagou e o que vale · na mesma escala</p>

      <div className="relative mt-2.5 h-7" aria-hidden>
        <span className="absolute top-2 left-0 flex h-3 gap-0.5 motion-size" style={{ width: `${toPercent(paid)}%` }}>
          {savings > 0 && (
            <span className="min-w-1 basis-0 rounded-full bg-slice-rest motion-size" style={{ flexGrow: savings }} />
          )}
          <span className="min-w-1 basis-0 rounded-full bg-ink motion-size" style={{ flexGrow: invested }} />
        </span>
        {gain > 0 && (
          <span
            className="absolute top-2 ml-0.5 h-3 min-w-1.5 rounded-full border border-lime-line bg-lime motion-size"
            style={{ left: `${toPercent(paid)}%`, width: `calc(${toPercent(gain)}% - 2px)` }}
          />
        )}
        {isDown && (
          <span
            className="hatch-over absolute top-1.5 h-4 min-w-1.5 rounded-full border-2 border-bad bg-surface motion-size"
            style={{ left: `${toPercent(now)}%`, width: `${toPercent(-gain)}%` }}
          />
        )}
        <span
          className="absolute inset-y-0 -translate-x-full border-l-2 border-dashed border-faint motion-size"
          style={{ left: `${toPercent(paid)}%` }}
        />
      </div>

      <ul className={legendClass}>
        {savings > 0 && (
          <LegendItem dot="bg-slice-rest" label="Reserva de emergência" value={formatCurrencyBRL(savings)} note="a CDI, estimado hoje" />
        )}
        <LegendItem dot="bg-ink" label="Pago pelos ativos" value={formatCurrencyBRL(invested)} note="pelo preço médio" />
        <LegendItem
          dot={isDown ? "hatch-over border border-bad" : "border border-lime-line bg-lime"}
          label={isDown ? "Perda" : "Ganho"}
          value={formatCurrencyBRL(Math.abs(gain))}
          note={formatChange(gain / invested)}
        />
        <LegendItem dot="border border-ink" label="Ativos valem" value={formatCurrencyBRL(value)} note="hoje" />
      </ul>
    </div>
  );
}

/**
 * A régua do patrimônio, como a do mês no painel: cada classe de ativo e o dinheiro guardado ocupam o seu pedaço
 * do que há hoje.
 */
export function WealthRuler({ assets, savings }: WealthRulerProps) {
  const total = round2(assets.value + savings);
  const slices = [
    ...assets.groups.map(({ assetClass, value }) => ({
      id: assetClass,
      label: CLASS_INFO[assetClass].label,
      color: CLASS_INFO[assetClass].color,
      ...SEGMENT[assetClass],
      value,
    })),
    ...(savings > 0
      ? [
          {
            id: "savings",
            label: "Reserva de emergência",
            color: "bg-slice-rest",
            name: "Reserva",
            text: "text-on-lime",
            value: savings,
          },
        ]
      : []),
  ];
  // Numa perda, o que foi pago passa do que há hoje: a régua encolhe para as duas barras caberem.
  const scale = Math.max(total, savings + assets.invested);

  return (
    <>
      <div className="@container mt-9 sm:mt-12">
        <p className="eyebrow mb-3">A régua do patrimônio · onde está o dinheiro hoje</p>
        <div
          className="flex h-14 gap-[3px] overflow-hidden rounded-[14px] motion-size sm:h-[72px]"
          style={{ width: `${(total / scale) * 100}%` }}
          aria-hidden
        >
          {slices.map((slice) => (
            <span
              key={slice.id}
              className={cn("@container flex min-w-1.5 basis-0 items-center rounded-[4px]", slice.color, slice.text)}
              style={{ flexGrow: slice.value }}
            >
              {/* O nome só aparece quando cabe inteiro. */}
              <span className="hidden whitespace-nowrap px-4 text-[14px] font-semibold @[6rem]:block">
                {slice.name}
              </span>
            </span>
          ))}
        </div>
        {/* A legenda traz todos os valores: nada depende só da cor. */}
        <ul className={legendClass}>
          {slices.map((slice) => (
            <LegendItem
              key={slice.id}
              dot={slice.color}
              label={slice.label}
              value={formatCurrencyBRL(slice.value)}
              note={formatShare(slice.value / total)}
            />
          ))}
        </ul>
      </div>

      {assets.invested > 0 && <GainTrack assets={assets} savings={savings} scale={scale} />}
    </>
  );
}
