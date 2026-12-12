import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { HealthBadge, SectionTitle } from "@/components/app/Health";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { MachineIcon } from "@/components/app/Schematics";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtMoney, inventory, machines, plants, matchesInventory } from "@/lib/data";
import { useAppState } from "@/lib/store";
import { pickTab, tabSearch } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const TABS = ["materiales", "criticos", "reservados"] as const;
const statusMap = { critico: { h: "crit", l: "Crítico" }, optimo: { h: "ok", l: "Óptimo" }, reservado: { h: "warn", l: "Reservado" } } as const;

export const Route = createFileRoute("/inventario")({
  validateSearch: tabSearch,
  head: () => ({ meta: [
    { title: "Inventario y Bodega · PetroTwin" },
    { name: "description", content: "Inventario inteligente de repuestos con búsqueda semántica y cotización con IA." },
    { property: "og:title", content: "Inventario y Bodega · PetroTwin" },
    { property: "og:description", content: "Inventario inteligente de repuestos con búsqueda semántica y cotización con IA." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Inventario,
});

function Inventario() {
  const tab = pickTab(Route.useSearch().tab, TABS);
  const navigate = Route.useNavigate();
  const { openProviders } = useAppState();
  const [q, setQ] = useState("");
  const [plant, setPlant] = useState("all");
  const [supplier, setSupplier] = useState("all");
  const [checked, setChecked] = useState<string[]>([]);
  const [active, setActive] = useState<string>(inventory[0]?.sku ?? "");

  const rows = useMemo(() => inventory.filter((i) =>
    (tab === "materiales" || (tab === "criticos" ? i.status === "critico" : i.status === "reservado")) &&
    matchesInventory(i, q) && (supplier === "all" || i.supplier === supplier) &&
    (plant === "all" || i.machines.some((id) => machines.find((m) => m.id === id)?.plantId === plant))), [tab, q, plant, supplier]);
  const sel = inventory.filter((i) => checked.includes(i.sku));
  const item = inventory.find((i) => i.sku === active);

  return (
    <div>
      <PageHeader title="INVENTARIO" subtitle="Repuestos de maquinaria por bodega, proveedor y criticidad">
        <Button asChild variant="outline">
          <Link to="/rdop" search={{ tab: "materiales" }}>Catálogo RDOP</Link>
        </Button>
        <div className="rounded-lg border bg-card px-4 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Stock seleccionado</div>
          <div className="flex gap-4 font-mono text-sm"><span>{sel.length} ítems</span><span>{sel.reduce((a, i) => a + i.qty, 0)} uds</span><span>{fmtMoney(sel.reduce((a, i) => a + i.qty * i.unitCost, 0))}</span></div>
        </div>
      </PageHeader>
      <div className="flex flex-wrap gap-2 px-6 pb-3">
        <div className="relative min-w-64 flex-1"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Búsqueda inteligente en inventario (ej. sello sulzer)" className="pl-9" /></div>
        <Select value={plant} onValueChange={setPlant}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas las plantas</SelectItem>{plants.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
        <Select value={supplier} onValueChange={setSupplier}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todos los proveedores</SelectItem>{[...new Set(inventory.map((i) => i.supplier))].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="px-6"><SubTabs value={tab} onChange={(t) => navigate({ search: { tab: t } })} tabs={[
        { id: "materiales", label: "Materiales", count: inventory.length },
        { id: "criticos", label: "Críticos", count: inventory.filter((i) => i.status === "critico").length },
        { id: "reservados", label: "Reservados", count: inventory.filter((i) => i.status === "reservado").length }]} /></div>
      <div className="grid gap-5 p-6 xl:grid-cols-[3fr_1fr]">
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr><th className="w-10 p-3" /><th className="p-3">Código (SKU)</th><th className="p-3">Repuesto de maquinaria</th><th className="p-3">Proveedor</th><th className="p-3">Cantidad</th><th className="p-3">Caducidad / vida útil</th><th className="p-3">Ubicación</th><th className="p-3">Estado</th></tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.sku} onClick={() => setActive(i.sku)} className={cn("cursor-pointer border-t hover:bg-muted/60", active === i.sku && "bg-accent/60")}>
                  <td className="p-3" onClick={(e) => e.stopPropagation()}><Checkbox checked={checked.includes(i.sku)} onCheckedChange={(c) => setChecked((p) => c ? [...p, i.sku] : p.filter((x) => x !== i.sku))} aria-label={`Seleccionar ${i.sku}`} /></td>
                  <td className="whitespace-nowrap p-3 font-mono text-xs">{i.sku}</td><td className="p-3">{i.name}</td><td className="p-3 text-muted-foreground">{i.supplier}</td>
                  <td className={cn("p-3 font-mono text-xs", i.qty < i.min && "text-crit")}>{i.qty} <span className="text-muted-foreground">/ mín {i.min}</span></td>
                  <td className="p-3 font-mono text-xs">{i.expiry}</td><td className="p-3 font-mono text-xs">{i.location}</td>
                  <td className="p-3"><HealthBadge health={statusMap[i.status].h} label={statusMap[i.status].l} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Sin resultados para esta búsqueda.</td></tr>}
            </tbody>
          </table>
        </div>
        {item && (
          <aside className="space-y-4 rounded-lg border bg-card p-4">
            <SectionTitle>Referencia visual del componente</SectionTitle>
            <div className="rounded-md border bg-muted/40 p-4"><MachineIcon type="Bomba" className="h-28 w-full text-muted-foreground" /></div>
            <div><div className="font-mono text-xs text-muted-foreground">{item.sku}</div><div className="font-medium">{item.name}</div><div className="mt-1 font-mono text-xs">{fmtMoney(item.unitCost)} / ud</div></div>
            <div><SectionTitle>Compatible con</SectionTitle><ul className="space-y-1 text-sm">{item.machines.map((id) => <li key={id}>{machines.find((m) => m.id === id)?.name}</li>)}</ul></div>
            <div><SectionTitle>Historial de reparación</SectionTitle>{item.repairs.length ? <ul className="space-y-1 font-mono text-xs">{item.repairs.map((r) => <li key={r}>{r}</li>)}</ul> : <p className="text-xs text-muted-foreground">Sin reparaciones registradas.</p>}</div>
            <Button className="w-full" onClick={() => openProviders(`${item.sku} · ${item.name}`)}><Sparkles className="size-4" /> Cotizar / Conectar con Proveedor vía IA</Button>
          </aside>
        )}
      </div>
    </div>
  );
}
