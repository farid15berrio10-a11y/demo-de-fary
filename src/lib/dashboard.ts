import { financial, inventory } from "./data";

export const windows = { year: "12 meses", half: "6 meses", quarter: "3 meses" };
export type WindowId = keyof typeof windows;
const lengths = { year: 12, half: 6, quarter: 3 };

export function operationsImpact(period: WindowId) {
  const months = financial.comparison.slice(-lengths[period]).map((m) => ({
    ...m,
    recovered: m.reactiva - m.predictiva,
    // The demo records protected capital in thousands.
    protectedCapital: m.capitalSalvado * 1000,
  }));
  const sum = (key: "reactiva" | "predictiva" | "protectedCapital") =>
    months.reduce((acc, m) => acc + m[key], 0);
  const reactive = sum("reactiva");
  const predictive = sum("predictiva");
  const recovered = reactive - predictive;
  return {
    period: months[0]?.mes + " – " + months.at(-1)?.mes + " 2026",
    months,
    reactive,
    predictive,
    recovered,
    rate: reactive ? (recovered / reactive) * 100 : null,
    perMonth: recovered / months.length,
    protectedCapital: sum("protectedCapital"),
  };
}

export type Impact = ReturnType<typeof operationsImpact>;

const stock = inventory.reduce<Record<string, number>>((values, item) => {
  values[item.category] = (values[item.category] ?? 0) + item.qty * item.unitCost;
  return values;
}, {});
export const stockByCategory = Object.entries(stock)
  .map(([name, value]) => ({ name, value }))
  .sort((a, b) => b.value - a.value);
