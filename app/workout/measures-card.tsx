"use client";

import { memo, useState } from "react";
import { Ruler } from "lucide-react";
import { toast } from "sonner";

import { saveMeasuresAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { HEIGHT_CM, WRIST_CM } from "@/lib/workout/body";
import { getBodyGoals, getGoalGap } from "@/services/body-goals.service";
import { getBodyWidths } from "@/services/body-shape.service";
import { getWeightTrend } from "@/services/workout-body.service";
import * as bodyService from "@/services/workout-body.service";
import type { DayMeasures, MeasureKey, Workout } from "@/types/workout";

import { BodyFigure } from "./body-figure";
import { MEASURES, formatDelta } from "./format";

/** O id do campo do peso de hoje: é para onde o botão do cabeçalho leva. */
export const FIRST_MEASURE_INPUT_ID = "measure-weight";

const GOALS = getBodyGoals(HEIGHT_CM, WRIST_CM);
const GOAL_WIDTHS = getBodyWidths([GOALS]);

function describeGap(key: MeasureKey, value: number): string {
  const gap = getGoalGap(key, GOALS[key], value);
  if (gap === 0) return "batida";
  return gap > 0 ? `faltam ${formatDecimal(gap, 1)}` : `${formatDecimal(-gap, 1)} acima`;
}

/** "meta 41 · faltam 6,1": a meta e a distância até ela, na linha de cada medida (em duas linhas num card estreito). */
function GoalNote({ measure, value }: { measure: MeasureKey; value: number | undefined }) {
  return (
    <span className="block text-[12.5px] leading-[1.35] font-normal text-muted @lg:text-[13px]">
      meta {measure === "waist" && "até "}
      {GOALS[measure]}
      {value !== undefined && (
        <>
          <span className="@max-lg:hidden"> · </span>
          <span className="@max-lg:block">{describeGap(measure, value)}</span>
        </>
      )}
    </span>
  );
}

type Drafts = Partial<Record<MeasureKey, string>>;

const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_92px_64px] items-center gap-2 px-3.5 @lg:grid-cols-[minmax(0,1.5fr)_64px_128px_92px] @lg:gap-4";
/** Com duas datas anteriores, o card largo ganha a coluna da mais antiga; com uma só ela ficaria vazia. */
const OLDER_COLUMNS = "@2xl:grid-cols-[minmax(0,1.5fr)_76px_76px_128px_104px]";

/** O ritmo do peso numa frase: para ganhar massa é a primeira coisa a olhar. */
function describeWeight(measures: Workout["measures"]): string | null {
  const trend = getWeightTrend(measures);
  if (!trend || trend.perWeek === null) return null;
  const pace = `${formatDelta(trend.perWeek)} kg por semana`;
  const position = trend.status === "low" ? "abaixo" : trend.status === "high" ? "acima" : "dentro";
  return `Peso: ${pace}, ${position} da faixa de ganho magro (${formatDecimal(trend.band.min, 2)} a ${formatDecimal(trend.band.max, 2)} kg).`;
}

interface MeasuresCardProps {
  measures: Workout["measures"];
  today: string;
  className?: string;
}

/** As medidas do corpo: as duas últimas, a de hoje digitada na própria tabela e a mudança ao lado. */
export const MeasuresCard = memo(function MeasuresCard({ measures, today, className }: MeasuresCardProps) {
  const [drafts, setDrafts] = useState<Drafts>({});
  const [selected, setSelected] = useState<MeasureKey>("arm");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const table = bodyService.getMeasureTable(measures, today);
  // A primeira coluna antiga some num card estreito.
  const dates = table.dates;
  const olderDate = dates.length > 1 ? dates[0] : null;
  const latestDate = dates.at(-1) ?? null;

  const textOf = (key: MeasureKey) => {
    const stored = table.rows[key].today;
    return drafts[key] ?? (stored === null ? "" : formatDecimal(stored, 2));
  };
  const changeOf = (key: MeasureKey) => {
    const typed = parseDecimal(textOf(key));
    return bodyService.getMeasureDelta(table.rows[key].past, typed !== null && typed > 0 ? typed : null);
  };

  const current = MEASURES.find((item) => item.key === selected) ?? MEASURES[0];
  const change = changeOf(current.key);
  const since = dates[0] ? ` desde ${dayMonthLabel(dates[0])}` : "";
  const title =
    change === null
      ? dates.length > 0
        ? `${current.label}: sem o que comparar ainda`
        : "Suas medidas começam hoje"
      : change === 0
        ? `${current.label} igual${since}`
        : `${current.label}: ${formatDelta(change)} ${current.unit}${since}`;
  const weight = describeWeight(measures);
  // O boneco segue o que está na tela: o digitado agora e, no que falta, as medições anteriores.
  const typedValues: DayMeasures = {};
  for (const { key } of MEASURES) {
    const value = parseDecimal(textOf(key));
    if (value !== null && value > 0) typedValues[key] = value;
  }
  const shown = [typedValues, ...dates.map((date) => measures[date]).reverse()];
  const widths = getBodyWidths(shown);
  const latestOf = (key: MeasureKey) => shown.map((values) => values[key]).find((value) => value !== undefined);
  const currentValue = latestOf(current.key);
  const hasDraft = Object.keys(drafts).length > 0;

  async function save() {
    const values: Partial<Record<MeasureKey, number>> = {};
    for (const { key, label } of MEASURES) {
      const text = textOf(key).trim();
      if (!text) continue;
      const value = parseDecimal(text);
      if (value === null || !(value > 0)) {
        setError(`${label}: use um número maior que zero, como 72,4.`);
        return;
      }
      values[key] = value;
    }

    setIsSaving(true);
    const result = await saveMeasuresAction({ date: today, values });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setDrafts({});
    toast.success(Object.keys(values).length > 0 ? "Medidas de hoje salvas." : "Medidas de hoje apagadas.");
  }

  return (
    <Card id="medidas" className={cn("@container", className)}>
      <div className="grid gap-8 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] @4xl:gap-10">
        <div className="hidden flex-col justify-between gap-5 rounded-[22px] bg-sunken px-6 pt-7 pb-6 @xl:flex">
          <BodyFigure
            widths={widths}
            goalWidths={GOAL_WIDTHS}
            selected={selected}
            value={currentValue === undefined ? null : `${formatDecimal(currentValue, 2)} ${current.unit}`}
            onSelect={setSelected}
            className="h-[300px] @4xl:h-[480px]"
          />
          <div className="flex min-h-[76px] flex-col gap-1">
            <p className="text-[16px] font-bold text-ink">Onde medir: {current.label}</p>
            <p className="text-[15px] text-muted">{current.where} O tracejado é a sua meta.</p>
          </div>
        </div>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="flex min-w-0 flex-col gap-[22px]"
        >
          <CardTitle
            icon={Ruler}
            title={title}
            subtitle={weight ? `Digite o valor de hoje e a mudança aparece ao lado. ${weight}` : "Digite o valor de hoje e a mudança aparece ao lado."}
          />
          <p className="-mt-3 text-[13px] text-muted @xl:hidden">Onde medir: {current.where}</p>

          <div className="-mx-3.5 mt-auto flex flex-col">
            <div aria-hidden className={cn(COLUMNS, olderDate && OLDER_COLUMNS, "pb-1.5 text-[12.5px] text-muted @lg:text-[13px]")}>
              <span>Medida</span>
              {olderDate && <span className="hidden text-right @2xl:block">{dayMonthLabel(olderDate)}</span>}
              <span className="hidden text-right @lg:block">{latestDate ? dayMonthLabel(latestDate) : "antes"}</span>
              <span className="text-right">Hoje, {dayMonthLabel(today)}</span>
              <span className="text-right">{dates[0] ? `Desde ${dayMonthLabel(dates[0])}` : "Mudança"}</span>
            </div>
            {MEASURES.map(({ key, label, unit }) => {
              const past = table.rows[key].past;
              const older = olderDate ? past[0] : null;
              const latest = past.at(-1) ?? null;
              const delta = changeOf(key);
              const show = (value: number | null | undefined) => (value === null || value === undefined ? "–" : formatDecimal(value, 2));
              return (
                <div
                  key={key}
                  onClick={() => setSelected(key)}
                  className={cn(COLUMNS, olderDate && OLDER_COLUMNS, "min-h-[60px] rounded-[16px] py-1", key === selected && "bg-raised")}
                >
                  <label htmlFor={`measure-${key}`} className="text-[15px] font-bold text-ink sm:text-[15px]">
                    {label} <span className="text-[13px] font-normal text-muted">{unit}</span>
                    <GoalNote measure={key} value={latestOf(key)} />
                  </label>
                  {olderDate && <span className="hidden text-right text-muted @2xl:block">{show(older)}</span>}
                  <span className="hidden text-right text-muted @lg:block">{show(latest)}</span>
                  <span className="text-right">
                    <input
                      id={`measure-${key}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder={latest === null ? "0" : formatDecimal(latest, 2)}
                      value={textOf(key)}
                      onFocus={() => setSelected(key)}
                      onChange={(event) => {
                        setDrafts({ ...drafts, [key]: event.target.value.replace(/[^\d.,]/g, "") });
                        setError(null);
                      }}
                      className="h-12 w-full max-w-28 rounded-[14px] border-[1.5px] border-faint bg-surface px-3 text-right text-[16px] font-bold text-ink placeholder:font-normal placeholder:text-faint"
                    />
                  </span>
                  <span className="text-right font-bold text-ink">
                    {delta === null ? "–" : delta === 0 ? "igual" : formatDelta(delta)}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-[13px] text-muted">
            Metas para {formatDecimal(HEIGHT_CM / 100, 2)} m e punho de {formatDecimal(WRIST_CM, 1)} cm. Peso e cintura seguem referências de saúde; as outras são
            proporções clássicas de quem treina há anos, um rumo e não um prazo.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p role="status" className={cn("text-[15px]", error ? "font-medium text-bad" : "text-muted")}>
              {error ?? "Meça uma vez por mês, no mesmo horário."}
            </p>
            <Button type="submit" variant="ink" disabled={!hasDraft || isSaving} className="min-h-[52px] w-full px-6 text-[15px] font-bold sm:w-auto">
              Salvar medidas
            </Button>
          </div>
        </form>
      </div>
    </Card>
  );
});
