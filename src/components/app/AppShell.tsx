import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home,
  ChartNoAxesCombined,
  Boxes,
  LayoutDashboard,
  Network,
  Package,
  Wrench,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAppState } from "@/lib/store";
import { ProviderDrawer } from "./ProviderDrawer";
import { CriticalMachineAlert } from "./CriticalMachineAlert";

const nav = [
  { to: "/", label: "Inicio", icon: Home },
  { to: "/planta", label: "Explorador de Planta", icon: Boxes },
  { to: "/despiece", label: "Despiece y Cascada", icon: Network },
  { to: "/inventario", label: "Inventario y Bodega", icon: Package },
  { to: "/rdop", label: "Inventarios RDOP", icon: ChartNoAxesCombined },
  { to: "/mantenimiento", label: "Mantenimiento", icon: Wrench },
  { to: "/dashboard", label: "Dashboard Ejecutivo", icon: LayoutDashboard },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { openProviders } = useAppState();
  return (
    <div className="flex min-h-screen bg-background font-sans">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 border-b border-sidebar-border px-5 py-5">
          <div className="grid size-8 place-items-center rounded-md bg-sidebar-primary font-mono text-sm font-bold text-sidebar-primary-foreground">
            PT
          </div>
          <div>
            <div className="text-sm font-semibold">PetroTwin</div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Oil & Gas
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {nav.map((n) => {
            const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "hover:bg-sidebar-accent/60",
                )}
              >
                <n.icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={() => openProviders("General")}
          className="m-3 flex items-center gap-2 rounded-md border border-sidebar-border px-3 py-2 text-left text-xs hover:bg-sidebar-accent"
        >
          <Sparkles className="size-4 text-sidebar-primary" /> Conexión IA Proveedores & Talleres
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <nav className="flex gap-1 overflow-x-auto border-b bg-card p-2 md:hidden">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="shrink-0 rounded-md px-3 py-1.5 text-xs"
              activeProps={{ className: "bg-accent text-accent-foreground" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <CriticalMachineAlert />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <ProviderDrawer />
    </div>
  );
}
