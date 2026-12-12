import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { InventoryImpact } from "@/components/dashboard/InventoryImpact";
import { OperationsImpact } from "@/components/dashboard/OperationsImpact";
import { Panel } from "@/components/rdop/Shared";
import { financial, fmtMoney, suppliers } from "@/lib/data";
import { stockByCategory } from "@/lib/dashboard";
import { pickTab, tabSearch } from "@/lib/tabs";

const tabs = [
  { id: "resumen", label: "Resumen de impacto" },
  { id: "contraste", label: "Reactivo vs. predictivo" },
  { id: "capital", label: "Capital y proveedores" },
];
const colors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];
const description =
  "Horas de paro evitadas, capital de trabajo y nivel de servicio en escenarios simulados.";

export const Route = createFileRoute("/dashboard")({
  validateSearch: tabSearch,
  head: () => ({
    meta: [
      { title: "Dashboard Ejecutivo · PetroTwin" },
      { name: "description", content: description },
      { property: "og:title", content: "Dashboard Ejecutivo · PetroTwin" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Radial({ value, label }: { value: number; label: string }) {
  const r = 42,
    c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-16 shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="9"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          strokeLinecap="round"
        />
      </svg>
      <div>
        <div className="text-2xl font-semibold">{value} %</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function Production() {
  return (
    <section className="space-y-4 border-t pt-5">
      <h2 className="text-lg font-semibold tracking-tight">
        Producción y gasto · Diciembre de 2026
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr]">
        <div className="rounded-xl border bg-card p-5 sm:col-span-2 xl:col-span-1">
          <p className="text-sm text-muted-foreground">Valor estimado de la producción mensual</p>
          <div className="my-1 text-2xl font-semibold">{fmtMoney(financial.monthlyProduction)}</div>
          <p className="text-sm text-teal-700 dark:text-teal-300">
            {fmtMoney(financial.savedByPrevention)} de ahorro estimado por prevención
          </p>
        </div>
        <Radial value={financial.efficiency} label="Eficiencia del modelo" />
        <Radial
          value={financial.predictedProductionPct}
          label={`Producción prevista · gasto ${fmtMoney(financial.predictedSpend)}`}
        />
      </div>
      <Panel title="Proyección trimestral de 2027">
        <div className="h-64">
          <ResponsiveContainer>
            <LineChart data={financial.quarterly}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="q"
                fontSize={11}
                tickFormatter={(q: string) => q.split(" ")[0] ?? q}
              />
              <YAxis yAxisId="l" fontSize={11} width={36} />
              <YAxis yAxisId="r" orientation="right" fontSize={11} width={32} />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="l"
                dataKey="produccion"
                name="Producción (MMbbl)"
                stroke="var(--chart-1)"
                strokeWidth={2}
              />
              <Line
                yAxisId="r"
                dataKey="gasto"
                name="Gasto (M USD)"
                stroke="var(--chart-4)"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </section>
  );
}

function Capital() {
  return (
    <>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Capital por categoría"
          action={
            <Link to="/inventario" className="text-sm text-primary hover:underline">
              Ver inventario
            </Link>
          }
        >
          <p className="text-sm text-muted-foreground">
            Stock de PetroTwin · {fmtMoney(stockByCategory.reduce((sum, c) => sum + c.value, 0))} en
            existencias
          </p>
          <div className="h-96">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={stockByCategory}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={95}
                >
                  {stockByCategory.map((c, i) => (
                    <Cell key={c.name} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => fmtMoney(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Tiempo de respuesta de proveedores">
          <p className="text-sm text-muted-foreground">Estimación en horas · PetroTwin</p>
          <div className="h-96">
            <ResponsiveContainer>
              <BarChart data={suppliers} layout="vertical">
                <XAxis type="number" fontSize={11} unit=" h" />
                <YAxis type="category" dataKey="name" width={110} fontSize={10} interval={0} />
                <Tooltip />
                <Bar
                  dataKey="etaHours"
                  name="Respuesta (h)"
                  fill="var(--chart-1)"
                  radius={[0, 3, 3, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <InventoryImpact />
    </>
  );
}

function Dashboard() {
  const tab = pickTab(
    Route.useSearch().tab,
    tabs.map((t) => t.id),
  );
  const navigate = Route.useNavigate();
  const openTab = (id: string) => navigate({ search: { tab: id } });
  return (
    <div className="mx-auto max-w-7xl pb-8">
      <PageHeader
        title="Dashboard Ejecutivo"
        subtitle="Todas las plantas · Simulación con datos sintéticos"
      >
        <Button asChild variant="outline" size="sm">
          <a href="/Informe_RDOP.docx" download="Informe_RDOP.docx">
            <FileText />
            Informe RDOP
          </a>
        </Button>
      </PageHeader>
      <div className="px-4 sm:px-6">
        <SubTabs value={tab} onChange={openTab} tabs={tabs} />
        <div className="mt-5 space-y-6">
          {tab !== "capital" && (
            <OperationsImpact detail={tab === "contraste"} onDetail={() => openTab("contraste")} />
          )}
          {tab === "resumen" && (
            <>
              <InventoryImpact />
              <Production />
            </>
          )}
          {tab === "capital" && <Capital />}
        </div>
      </div>
    </div>
  );
}
