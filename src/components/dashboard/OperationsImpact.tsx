import { useState } from "react";
import { ArrowDownRight, ArrowRight, Clock3, Wallet } from "lucide-react";
import { DataTable, Panel, Toggle } from "@/components/rdop/Shared";
import { fmtMoney } from "@/lib/data";
import { fmt, pct } from "@/lib/rdop";
import { operationsImpact, windows, type Impact, type WindowId } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

function ImpactSummary({ data }: { data: Impact }) {
  return (
    <div
      aria-live="polite"
      className="flex flex-col justify-between gap-5 bg-slate-900 p-5 text-white sm:p-6"
    >
      <div>
        <p className="flex items-center gap-2 text-sm font-medium text-slate-200">
          <Clock3 className="size-4 text-teal-300" />
          Horas de paro evitadas
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <strong className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
            {fmt(data.recovered)} h
          </strong>
          {data.rate !== null && (
            <span className="flex items-center gap-1 rounded-md bg-teal-300/15 px-2 py-1 text-sm font-semibold text-teal-200">
              <ArrowDownRight className="size-4" aria-hidden="true" />
              {pct(data.rate)} menos
            </span>
          )}
        </div>
        <p className="mt-2 text-sm text-slate-300">
          En promedio, {fmt(data.perMonth, 1)} horas menos al mes.
        </p>
      </div>
      <div className="space-y-3">
        {(
          [
            ["Reactivo", data.reactive, "bg-slate-400"],
            ["Predictivo", data.predictive, "bg-teal-300"],
          ] as const
        ).map(([name, value, color]) => (
          <div key={name}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{name}</span>
              <span className="font-semibold tabular-nums">{fmt(value)} h</span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                aria-hidden="true"
                className={cn("h-full rounded-full motion-safe:transition-[width]", color)}
                style={{ width: (100 * value) / Math.max(data.reactive, data.predictive, 1) + "%" }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-white/15 pt-4">
        <span className="flex items-center gap-2 text-xs text-slate-300">
          <Wallet className="size-4" />
          Capital protegido estimado
        </span>
        <strong className="text-lg font-medium tabular-nums">
          {fmtMoney(data.protectedCapital)}
        </strong>
      </div>
    </div>
  );
}

function MonthlyChart({ months }: Pick<Impact, "months">) {
  const [active, setActive] = useState(months.length - 1);
  const selected = months[active]!;
  const top =
    Math.ceil(Math.max(...months.flatMap((m) => [m.reactiva, m.predictiva]), 1) / 20) * 20;
  const x = (i: number) => ((i + 0.5) * 100) / months.length;
  const y = (v: number) => 100 - (100 * v) / top;
  const points = (key: "reactiva" | "predictiva") => months.map((m, i) => x(i) + "," + y(m[key]));
  const reactive = points("reactiva");
  const predictive = points("predictiva");
  const area = reactive.concat(predictive.slice().reverse()).join(" ");
  return (
    <figure className="@container/chart flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Horas de paro por mes</h3>
        <div className="flex gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-5 border-t-2 border-dashed border-slate-500" />
            Reactivo
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-5 border-t-[3px] border-teal-600" />
            Predictivo
          </span>
        </div>
      </figcaption>
      <div className="relative mt-1 mb-6 ml-7 min-h-40 flex-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            aria-hidden="true"
            className="absolute w-full border-t border-border"
            style={{ bottom: i * 25 + "%" }}
          >
            <span className="absolute right-full -translate-y-1/2 pr-2 text-[11px] tabular-nums text-muted-foreground">
              {(i * top) / 4}
            </span>
          </div>
        ))}
        <svg
          className="absolute inset-0 size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points={area} className="fill-teal-500/10" />
          <polyline
            points={reactive.join(" ")}
            fill="none"
            className="stroke-slate-500"
            strokeWidth="2"
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={predictive.join(" ")}
            fill="none"
            className="stroke-teal-600"
            strokeWidth="3"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div role="group" aria-label="Seleccionar mes" className="absolute inset-0 flex">
          {months.map((m, i) => (
            <button
              key={m.mes}
              type="button"
              aria-pressed={i === active}
              aria-label={`${m.mes}, reactivo ${m.reactiva} h, predictivo ${m.predictiva} h, ${m.recovered} h evitadas`}
              onFocus={() => setActive(i)}
              onPointerEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              className="relative min-w-0 flex-1 cursor-pointer rounded-sm outline-primary hover:bg-teal-500/5"
            >
              {i === active && (
                <span className="absolute top-0 left-1/2 h-full border-l border-slate-400" />
              )}
              {(["reactiva", "predictiva"] as const).map((key) => (
                <span
                  key={key}
                  aria-hidden="true"
                  style={{ top: y(m[key]) + "%" }}
                  className={cn(
                    "absolute left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card",
                    key === "reactiva" ? "bg-slate-500" : "bg-teal-600",
                    i === active && "size-3 shadow-sm",
                  )}
                />
              ))}
              <span
                className={cn(
                  "absolute top-full left-1/2 mt-2 -translate-x-1/2 text-[10px] sm:text-xs",
                  i === active
                    ? "font-bold text-teal-700 dark:text-teal-300"
                    : "text-muted-foreground",
                  months.length === 12 && i % 2 === 1 && "@max-sm/chart:invisible",
                )}
              >
                {m.mes}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm tabular-nums">
        <span className="flex items-center gap-2">
          <strong>{selected.mes}</strong>
          {selected.reactiva} h <ArrowRight className="size-3.5" />
          {selected.predictiva} h
        </span>
        <strong className="text-teal-700 dark:text-teal-300">{selected.recovered} h menos</strong>
      </div>
    </figure>
  );
}

export function OperationsImpact({ detail, onDetail }: { detail: boolean; onDetail: () => void }) {
  const [period, setPeriod] = useState<WindowId>("year");
  const data = operationsImpact(period);
  const best = data.months.reduce((a, b) => (a.recovered > b.recovered ? a : b));
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Impacto de la optimización</h2>
          <p className="text-sm text-muted-foreground">
            Mantenimiento reactivo frente a predictivo · {data.period}
          </p>
        </div>
        <Toggle label="Periodo operativo" choices={windows} value={period} onChange={setPeriod} />
      </div>
      <div className="@container">
        <div className="grid overflow-hidden rounded-xl border bg-card shadow-sm @3xl:grid-cols-[minmax(20rem,2fr)_3fr]">
          <ImpactSummary data={data} />
          <MonthlyChart key={period} months={data.months} />
        </div>
      </div>
      {detail ? (
        <Panel
          title="Desglose mensual"
          action={
            <span className="text-xs text-muted-foreground">
              Simulación PetroTwin · {data.period}
            </span>
          }
        >
          <DataTable
            label="Comparación mensual de horas de paro"
            headers={[
              "Mes",
              "Reactivo",
              "Predictivo",
              "Horas evitadas",
              "Reducción",
              "Capital protegido",
            ]}
            rows={[
              ...data.months.map((m) => [
                m.mes,
                m.reactiva + " h",
                m.predictiva + " h",
                m.recovered + " h",
                pct(m.reactiva ? (100 * m.recovered) / m.reactiva : null),
                fmtMoney(m.protectedCapital),
              ]),
              [
                "Total",
                data.reactive + " h",
                data.predictive + " h",
                data.recovered + " h",
                pct(data.rate),
                fmtMoney(data.protectedCapital),
              ],
            ]}
          />
          <p className="mt-4 text-sm">
            Mayor diferencia mensual · {best.mes} 2026 · {best.recovered} h evitadas (
            {best.reactiva} h frente a {best.predictiva} h).
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            El porcentaje del periodo usa las horas totales. Se dividen las {data.recovered} horas
            evitadas entre las {data.reactive} horas del escenario reactivo. El capital protegido
            suma las estimaciones mensuales de la demo.
          </p>
        </Panel>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            La franja entre las líneas representa las horas evitadas. Selecciona un mes para ver el
            cambio.
          </span>
          <button
            type="button"
            onClick={onDetail}
            className="flex cursor-pointer items-center gap-1 font-medium text-primary hover:underline"
          >
            Ver desglose mensual <ArrowRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
}
