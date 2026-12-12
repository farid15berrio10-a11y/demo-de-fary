import snapshot from "./rdop-data.json";

export const { run, policies, months, materials } = snapshot;
export const repository = "https://github.com/GreisonCastilla/estuario_hackaton_econova";
export const source = repository + "/blob/24ab6d584311b3b5d04ed42428a1ecb96d10ed39";
export const names = {
  P0_obs: "P0 observada",
  P0_sim: "P0 simulada",
  P1: "P1 estadística",
  P2: "P2 predictiva",
};
export type Policy = keyof typeof policies;
export const ids = Object.keys(names) as Policy[];
export type Material = (typeof materials)[number];

export function fmt(value: number, digits = 0) {
  return value.toLocaleString("es-CO", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const money = (value: number) => fmt(value) + " M COP";
export const pct = (value: number | null) =>
  value === null ? "Sin demanda" : fmt(value, 1) + " %";

// Same valuation as analytics/kpis.py. Only COP amounts can be summed across units.
export function monthly(selection: Material[], length: number) {
  const known = selection.filter((m) => m.series !== null);
  if (!known.length) return [];
  return months
    .map((month, i) => {
      let stock = 0,
        transit = 0,
        demand = 0,
        served = 0,
        shortages = 0;
      for (const { series, cost } of known) {
        if (!series) continue;
        stock += series.stock[i]! * cost;
        transit += series.transit[i]! * cost;
        demand += series.demand[i]! * cost;
        served += series.served[i]! * cost;
        if (series.demand[i]! > series.served[i]!) shortages++;
      }
      return { month, stock, transit, demand, served, shortages };
    })
    .slice(-length);
}

export function totals(rows: ReturnType<typeof monthly>) {
  const last = rows.at(-1);
  if (!last) return null;
  const sum = (key: "stock" | "demand" | "served" | "shortages") =>
    rows.reduce((acc, row) => acc + row[key], 0);
  const demand = sum("demand");
  return {
    average: sum("stock") / rows.length,
    stock: last.stock,
    transit: last.transit,
    service: demand ? (100 * sum("served")) / demand : null,
    shortages: sum("shortages"),
  };
}

export function matchMaterials(query: string, group: string) {
  const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const q = normalize(query);
  return materials.filter(
    (m) =>
      (group === "Todas" || group.includes(m.group)) && normalize(m.id + " " + m.name).includes(q),
  );
}
