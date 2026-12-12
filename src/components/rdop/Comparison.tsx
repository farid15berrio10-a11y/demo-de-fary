import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import {
  fmt,
  ids,
  materials,
  money,
  monthly,
  names,
  pct,
  policies,
  totals,
  type Policy,
} from "@/lib/rdop";
import { cn } from "@/lib/utils";
import { DataTable, Panel, Stats, Toggle } from "./Shared";

const periods = { average: "Promedio", closing: "Al cierre" };
const options = { P1: "P1", P2: "P2" };
const colors = {
  P0_obs: "bg-chart-5/60",
  P0_sim: "bg-chart-5",
  P1: "bg-chart-2",
  P2: "bg-chart-1",
};
const { P0_obs: observed, P0_sim: base } = policies;

const transit = Math.round(totals(monthly(materials, 12))!.transit / 1e6);

function row(label: string, cell: (p: (typeof policies)[Policy]) => string | number) {
  return [label, ...ids.map((id) => cell(policies[id]))];
}

export function Comparison() {
  const [period, setPeriod] = useState<keyof typeof periods>("average");
  const [choice, setChoice] = useState<keyof typeof options>("P2");
  const policy = policies[choice];
  const released = period === "average" ? policy.releasedAverage : policy.releasedClosing;
  const max = Math.max(...ids.map((id) => policies[id][period]));
  const Arrow = released > 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <>
      <Stats
        items={[
          ["Bodega al cierre", money(observed.closing), "P0 observada · nov 2026"],
          ["En tránsito", money(transit), money(observed.closing + transit) + " con bodega"],
          [
            "Excedente al cierre",
            money(observed.excess),
            fmt((100 * observed.excess) / observed.closing) + " % del valor en bodega",
          ],
          [
            "Servicio crítico A/B",
            pct(observed.serviceAB),
            observed.stockoutsAB + " faltantes · material-mes",
          ],
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel
          title="Capital en bodega"
          action={
            <Toggle
              label="Periodo del capital"
              choices={periods}
              value={period}
              onChange={setPeriod}
            />
          }
        >
          <div className="space-y-4">
            {ids.map((id) => (
              <div key={id}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2">
                    {names[id]}
                    {id === "P0_sim" && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[11px]">Base</span>
                    )}
                  </span>
                  <strong className="font-medium tabular-nums">
                    {money(policies[id][period])}
                  </strong>
                </div>
                <div className="h-3 rounded-sm bg-muted" aria-hidden="true">
                  <div
                    className={cn("h-full rounded-sm motion-safe:transition-[width]", colors[id])}
                    style={{ width: (100 * policies[id][period]) / max + "%" }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs text-muted-foreground">
            {period === "average"
              ? "Promedio de los 12 cierres mensuales"
              : "Saldo de noviembre de 2026"}{" "}
            · Excluye el inventario en tránsito.
          </p>
        </Panel>
        <Panel
          title="Cambio frente a P0 simulada"
          action={
            <Toggle
              label="Política a comparar"
              choices={options}
              value={choice}
              onChange={setChoice}
            />
          }
        >
          <div aria-live="polite" className="space-y-4">
            <div
              className={cn(
                "rounded-lg p-4",
                released > 0 ? "bg-accent/70 text-accent-foreground" : "bg-muted",
              )}
            >
              <span className="text-xs font-medium">
                {names[choice]} · {periods[period]}
              </span>
              <div className="my-1 flex items-center gap-1.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                <Arrow aria-hidden="true" />
                {money(Math.abs(released))}
              </div>
              <div className="text-sm">
                {fmt((Math.abs(released) * 100) / base[period], 2)} %{" "}
                {released > 0 ? "menos" : "más"} capital inmovilizado
              </div>
            </div>
            <dl className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between gap-2">
                <dt>Servicio A/B</dt>
                <dd className="font-medium">
                  {pct(base.serviceAB)} → {pct(policy.serviceAB)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Faltantes A/B</dt>
                <dd className="font-medium">
                  {base.stockoutsAB} → {policy.stockoutsAB}
                </dd>
              </div>
            </dl>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Servicio y faltantes cubren los 12 meses. La variación de capital se calcula con la
              liberación publicada y la base redondeada.
            </p>
          </div>
        </Panel>
      </div>
      <Panel
        title="Comparación de políticas"
        action={<span className="text-xs text-muted-foreground">Montos en millones de COP</span>}
      >
        <DataTable
          label="Indicadores por política"
          headers={["Indicador", ...ids.map((id) => names[id])]}
          rows={[
            row("Capital promedio", (p) => fmt(p.average)),
            row("Capital al cierre", (p) => fmt(p.closing)),
            row("Liberación promedio", (p) =>
              p.releasedAverage === null ? "—" : fmt(p.releasedAverage),
            ),
            row("Liberación al cierre", (p) =>
              p.releasedClosing === null
                ? "—"
                : fmt(p.releasedClosing) + (p === policies.P1 ? "*" : ""),
            ),
            row("Excedente al cierre", (p) => fmt(p.excess)),
            row("Servicio valorizado", (p) => pct(p.service)),
            row("Servicio crítico A/B", (p) => pct(p.serviceAB)),
            row("Faltantes A/B (material-mes)", (p) => p.stockoutsAB),
          ]}
        />
        <div className="mt-4 space-y-2 text-sm leading-relaxed">
          <p>
            <strong>P2 usa 336 M COP menos en promedio que P1.</strong> P1 atiende 1,4 puntos
            porcentuales más de la demanda A/B y registra un faltante menos.
          </p>
          <p>
            El servicio mide la demanda atendida por valor. Cada material A/B con faltante durante
            un mes cuenta como un evento, independientemente de las unidades faltantes.
          </p>
          <p>
            La liberación compara cada alternativa con P0 simulada. El promedio y el cierre miden el
            mismo efecto en momentos distintos. Sumarlos duplicaría el efecto. Ninguno equivale a
            utilidad anual.
          </p>
          <p className="text-xs text-muted-foreground">
            * El guion publica 930 M COP para P1. Los saldos redondeados dan 929 M COP. Para P2, 315
            / 4.412 da 7,14 % y el guion publica 7,2 %. Se conservan los montos reportados.
          </p>
        </div>
      </Panel>
    </>
  );
}
