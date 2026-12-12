import { useState } from "react";
import {
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmt, matchMaterials, monthly, pct, totals } from "@/lib/rdop";
import { DataTable, Panel, Stats, Toggle } from "./Shared";

const periods = { "12": "12 meses", "60": "60 meses" };

function csvUrl(rows: ReturnType<typeof monthly>) {
  const lines = [
    "Mes;Bodega COP;Tránsito COP;Demanda COP;Atendido COP;Faltantes material-mes",
    ...rows.map((r) => [r.month, r.stock, r.transit, r.demand, r.served, r.shortages].join(";")),
  ];
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + lines.join("\r\n"));
}

export function Materials({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [group, setGroup] = useState("Todas");
  const [period, setPeriod] = useState<keyof typeof periods>("12");
  const selection = matchMaterials(query, group);
  const rows = monthly(selection, Number(period));
  const summary = totals(rows);
  const count = selection.filter((m) => m.series).length;
  const toMillions = (cop: number) =>
    cop < 1e6 ? fmt(cop) + " COP" : fmt(cop / 1e6, 1) + " M COP";
  const clear = () => {
    setQuery("");
    setGroup("Todas");
  };
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-44 flex-1 text-xs font-medium">
          Buscar material
          <Input
            type="search"
            className="mt-1 bg-card"
            placeholder="Código o descripción"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="text-xs font-medium">
          Clase
          <select
            className="mt-1 block h-9 rounded-md border bg-card px-3 text-sm"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            {["Todas", "AB", "ABC", "DE", "A", "B", "C", "D", "E"].map((g) => (
              <option key={g} value={g}>
                {g === "Todas" ? g : g.split("").join("/")}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={clear}>
          Limpiar filtros
        </Button>
        <Toggle label="Histórico observado" choices={periods} value={period} onChange={setPeriod} />
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {selection.length} materiales en la selección · {count} con histórico ·{" "}
        {selection.length - count} sin histórico
      </p>
      {summary ? (
        <>
          <Stats
            items={[
              ["Capital promedio", toMillions(summary.average), periods[period]],
              ["Bodega al cierre", toMillions(summary.stock), "Noviembre de 2026"],
              ["En tránsito al cierre", toMillions(summary.transit), "Noviembre de 2026"],
              [
                "Servicio valorizado",
                pct(summary.service),
                fmt(summary.shortages) + " faltantes · material-mes",
              ],
            ]}
          />
          <Panel
            title="Inventario observado · millones de COP"
            action={
              <Button asChild variant="outline" size="sm">
                <a download={"RDOP-" + group + "-" + period + "m.csv"} href={csvUrl(rows)}>
                  <Download />
                  Exportar serie CSV
                </a>
              </Button>
            }
          >
            <div className="mb-3 flex flex-wrap gap-4 text-xs">
              <span className="flex items-center gap-2">
                <span className="w-5 border-t-[3px] border-primary" />
                En bodega
              </span>
              <span className="flex items-center gap-2">
                <span className="w-5 border-t-[3px] border-dashed border-chart-2" />
                En tránsito
              </span>
            </div>
            <div className="h-60" aria-label="Evolución mensual de bodega y tránsito">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 18, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="month"
                    tickFormatter={(m: string) => m.slice(5) + "/" + m.slice(2, 4)}
                    fontSize={11}
                    minTickGap={12}
                    tickLine={false}
                  />
                  <YAxis
                    width={48}
                    fontSize={11}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => fmt(v / 1e6, v % 1e6 ? 2 : 0)}
                  />
                  <Tooltip formatter={(v: number) => fmt(v) + " COP"} />
                  <Line
                    dataKey="stock"
                    name="Bodega"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    dataKey="transit"
                    name="En tránsito"
                    stroke="var(--chart-2)"
                    strokeDasharray="6 3"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              El servicio es el valor atendido dividido por el valor demandado durante el periodo.
              La gráfica y el CSV incluyen solo los materiales filtrados con histórico.
            </p>
            <details className="mt-3">
              <summary className="mb-3 cursor-pointer text-sm font-medium text-primary">
                Ver cifras mensuales en COP
              </summary>
              <DataTable
                label="Serie mensual filtrada"
                headers={["Mes", "Bodega", "Tránsito", "Demanda", "Atendido", "Faltantes"]}
                rows={rows.map((r) => [
                  r.month,
                  fmt(r.stock),
                  fmt(r.transit),
                  fmt(r.demand),
                  fmt(r.served),
                  r.shortages,
                ])}
              />
            </details>
          </Panel>
        </>
      ) : (
        <p className="rounded-lg border bg-card p-6">
          {selection.length
            ? "Datos insuficientes para esta selección. Los materiales nuevos no tienen histórico."
            : "Ningún material coincide con los filtros."}
        </p>
      )}
      {selection.length > 0 && (
        <Panel title="Catálogo al cierre · noviembre de 2026">
          <p className="mb-3 text-sm text-muted-foreground">
            Selecciona un código para consultar su evolución.
          </p>
          <div className="max-h-96 overflow-auto rounded-md border">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="sticky top-0 bg-muted text-xs">
                <tr>
                  {[
                    "Código",
                    "Descripción",
                    "Clase",
                    "Bodega",
                    "Tránsito",
                    "Costo unitario (COP)",
                  ].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {selection.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/50">
                    <th className="px-3 py-2 font-medium whitespace-nowrap" scope="row">
                      <button
                        type="button"
                        className="cursor-pointer text-primary underline underline-offset-4"
                        onClick={() => {
                          setQuery(m.id);
                          window.scrollTo({ top: 0 });
                        }}
                      >
                        {m.id}
                      </button>
                    </th>
                    <td className="min-w-40 px-3 py-2">{m.name}</td>
                    <td className="px-3 py-2">{m.group}</td>
                    {m.series ? (
                      <>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {m.series.stock.at(-1)} {m.unit}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {m.series.transit.at(-1)} {m.unit}
                        </td>
                      </>
                    ) : (
                      <td className="px-3 py-2 text-muted-foreground" colSpan={2}>
                        Sin histórico
                      </td>
                    )}
                    <td className="px-3 py-2 text-right">{fmt(m.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
