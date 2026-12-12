import { ModelPicker } from "@/components/app/ModelPicker";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChartNoAxesCombined,
  Boxes,
  LayoutDashboard,
  Network,
  Package,
  Wrench,
} from "lucide-react";
import { HealthBadge } from "@/components/app/Health";
import { financial, fmtMoney, inventory, machines, tickets } from "@/lib/data";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Inicio · PetroTwin" },
      {
        name: "description",
        content: "Resumen de salud de la flota, stock crítico y fallas abiertas en tus plantas.",
      },
      { property: "og:title", content: "Inicio · PetroTwin" },
      {
        property: "og:description",
        content: "Resumen de salud de la flota, stock crítico y fallas abiertas en tus plantas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Inicio,
});

const modules = [
  {
    to: "/planta",
    title: "Explorador de Planta",
    desc: "Modelo 3D, esquema y telemetría",
    icon: Boxes,
  },
  {
    to: "/despiece",
    title: "Despiece y Cascada",
    desc: "Piezas, dependencias y predicción",
    icon: Network,
  },
  {
    to: "/inventario",
    title: "Inventario y Bodega",
    desc: "Repuestos, críticos y reservados",
    icon: Package,
  },
  {
    to: "/rdop",
    title: "Inventarios RDOP",
    desc: "Capital, servicio y políticas de inventario",
    icon: ChartNoAxesCombined,
  },
  {
    to: "/mantenimiento",
    title: "Mantenimiento",
    desc: "Incidencias, órdenes e historial",
    icon: Wrench,
  },
  {
    to: "/dashboard",
    title: "Dashboard Ejecutivo",
    desc: "Paros evitados, capital y servicio",
    icon: LayoutDashboard,
  },
] as const;

function Inicio() {
  const { setMachineId, setPlantId } = useAppState();
  const critical = machines.filter((m) => m.health < 50);
  const stats = [
    { k: "Equipos monitoreados", v: String(machines.length) },
    { k: "En estado crítico", v: String(critical.length) },
    { k: "Repuestos bajo mínimo", v: String(inventory.filter((i) => i.qty < i.min).length) },
    { k: "Ahorro del mes", v: fmtMoney(financial.savedByPrevention) },
  ];
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        12 dic 2026
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Buenas noches</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">
        {critical.length} equipos necesitan atención y hay{" "}
        {tickets.filter((t) => t.kind === "issue").length} incidencias abiertas.
      </p>

      <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.k} className="bg-card p-5">
            <div className="font-mono text-2xl font-semibold">{s.v}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.k}</div>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <ModelPicker />
      </div>

      <Link
        to="/rdop"
        className="mt-5 flex items-center gap-4 rounded-lg border border-primary/20 bg-accent/60 p-5 transition-colors hover:bg-accent"
      >
        <ChartNoAxesCombined className="size-6 shrink-0 text-primary" />
        <div className="flex-1">
          <div className="font-semibold">Inventarios RDOP · Reto de bodegas</div>
          <p className="mt-1 text-sm text-accent-foreground">
            Compara tres políticas de inventario y explora 100 materiales del catálogo sintético.
          </p>
        </div>
        <ArrowRight className="size-5 shrink-0 text-primary" />
      </Link>

      <h2 className="mt-12 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Requieren atención
      </h2>
      <ul className="divide-y rounded-lg border bg-card">
        {critical.map((m) => (
          <li key={m.id}>
            <Link
              to="/despiece"
              onClick={() => {
                setPlantId(m.plantId);
                setMachineId(m.id);
              }}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-muted/50"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{m.name}</div>
                <div className="font-mono text-xs text-muted-foreground">{m.location}</div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <HealthBadge value={m.health} />
                <ArrowRight className="size-4 text-muted-foreground" />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Módulos
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => (
          <Link
            key={m.to}
            to={m.to}
            className="group rounded-lg border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <m.icon className="size-5 text-primary" strokeWidth={1.5} />
            <div className="mt-4 font-medium">{m.title}</div>
            <div className="mt-1 text-sm text-muted-foreground">{m.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
