import { createFileRoute, Link } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { SectionTitle } from "@/components/app/Health";
import { financial, fmtMoney, inventory, suppliers } from "@/lib/data";
import { pickTab, tabSearch } from "@/lib/tabs";

const TABS = ["resumen", "contraste", "capital"] as const;
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export const Route = createFileRoute("/dashboard")({
  validateSearch: tabSearch,
  head: () => ({ meta: [
    { title: "Dashboard Ejecutivo · PetroTwin" },
    { name: "description", content: "Producción, ahorro por prevención y eficiencia del modelo predictivo." },
    { property: "og:title", content: "Dashboard Ejecutivo · PetroTwin" },
    { property: "og:description", content: "Producción, ahorro por prevención y eficiencia del modelo predictivo." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function Radial({ value, label }: { value: number; label: string }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4 rounded-lg border bg-card p-5">
      <svg viewBox="0 0 100 100" className="size-24 -rotate-90"><circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" /><circle cx="50" cy="50" r={r} fill="none" stroke="var(--primary)" strokeWidth="9" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} strokeLinecap="round" /></svg>
      <div><div className="font-mono text-3xl font-semibold">{value}%</div><div className="text-sm text-muted-foreground">{label}</div></div>
    </div>
  );
}

function Dashboard() {
  const tab = pickTab(Route.useSearch().tab, TABS);
  const navigate = Route.useNavigate();
  const byCat = Object.entries(inventory.reduce<Record<string, number>>((a, i) => { a[i.category] = (a[i.category] ?? 0) + i.qty * i.unitCost + i.unitCost; return a; }, {})).map(([name, value]) => ({ name, value }));
  return (
    <div>
      <PageHeader title="Dashboards Ejecutivos y Capital Optimizado" subtitle="Diciembre 2026 · todas las plantas">
        <Button asChild variant="outline">
          <Link to="/rdop">Comparar políticas RDOP</Link>
        </Button>
      </PageHeader>
      <div className="px-6"><SubTabs value={tab} onChange={(t) => navigate({ search: { tab: t } })} tabs={[{ id: "resumen", label: "Resumen" }, { id: "contraste", label: "Reactivo vs Predictivo" }, { id: "capital", label: "Capital y Proveedores" }]} /></div>
      <div className="space-y-5 p-6">
        {tab === "resumen" && (<>
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr_1fr]">
            <div className="rounded-lg border bg-card p-6">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Cantidad monetaria estimada de producción mensual</div>
              <div className="mt-2 font-mono text-4xl font-semibold">{fmtMoney(financial.monthlyProduction)}</div>
              <div className="mt-3 font-mono text-sm text-ok">+{fmtMoney(financial.savedByPrevention)} ahorrados por prevención de paros</div>
            </div>
            <Radial value={financial.efficiency} label="Eficiencia aplicando el modelo" />
            <Radial value={financial.predictedProductionPct} label={`Producción prevista · gasto ${fmtMoney(financial.predictedSpend)}`} />
          </div>
          <div className="rounded-lg border bg-card p-4"><SectionTitle hint="MMbbl">Proyección trimestral</SectionTitle>
            <div className="h-64"><ResponsiveContainer><LineChart data={financial.quarterly}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="q" fontSize={11} /><YAxis yAxisId="l" fontSize={11} /><YAxis yAxisId="r" orientation="right" fontSize={11} /><Tooltip /><Legend /><Line yAxisId="l" dataKey="produccion" name="Producción (MMbbl)" stroke="var(--chart-1)" strokeWidth={2} /><Line yAxisId="r" dataKey="gasto" name="Gasto (M USD)" stroke="var(--chart-4)" strokeWidth={2} /></LineChart></ResponsiveContainer></div></div>
        </>)}
        {tab === "contraste" && (
          <div className="rounded-lg border bg-card p-4">
            <SectionTitle hint="horas de paro / mes">Operación normal (reactiva) vs. modelo de optimización predictiva</SectionTitle>
            <div className="h-80"><ResponsiveContainer><AreaChart data={financial.comparison}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend /><Area dataKey="reactiva" name="Reactiva" stroke="var(--crit)" fill="var(--crit)" fillOpacity={0.15} /><Area dataKey="predictiva" name="Predictiva" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} /></AreaChart></ResponsiveContainer></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3 font-mono text-sm">
              <div className="rounded-md border p-3">−68% tiempos muertos</div><div className="rounded-md border p-3">Detección 96 h antes</div><div className="rounded-md border p-3">{fmtMoney(financial.comparison.reduce((a, c) => a + c.capitalSalvado, 0) * 1000)} capital salvado</div>
            </div>
          </div>
        )}
        {tab === "capital" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-lg border bg-card p-4"><SectionTitle>Capital invertido en stock por categoría</SectionTitle>
              <div className="h-72"><ResponsiveContainer><PieChart><Pie data={byCat} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>{byCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={(v: number) => fmtMoney(v)} /><Legend /></PieChart></ResponsiveContainer></div></div>
            <div className="rounded-lg border bg-card p-4"><SectionTitle hint="horas">Respuesta de proveedores conectados por IA</SectionTitle>
              <div className="h-72"><ResponsiveContainer><BarChart data={suppliers} layout="vertical" margin={{ left: 40 }}><XAxis type="number" fontSize={11} /><YAxis type="category" dataKey="name" width={150} fontSize={10} /><Tooltip /><Bar dataKey="etaHours" name="ETA (h)" fill="var(--chart-1)" radius={[0, 3, 3, 0]} /></BarChart></ResponsiveContainer></div></div>
          </div>
        )}
      </div>
    </div>
  );
}
