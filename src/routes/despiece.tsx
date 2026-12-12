import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore, type ComponentProps } from "react";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Star,
  Triangle,
  Circle,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Pump3DViewer } from "@/components/app/Pump3DViewer";
import {
  PumpFaultMetersCard,
  PumpPartFullDetailsGrid,
  PumpPartsGridSelector,
  PumpPartSummaryCard,
} from "@/components/app/PumpDetailPanel";
import {
  CreateFaultReportDialog,
  FaultReportsListDialog,
  useFaultReports,
} from "@/components/app/FaultReportModals";
import { HealthBadge, SectionTitle } from "@/components/app/Health";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { Button } from "@/components/ui/button";
import { fmtMoney, machines, type Machine } from "@/lib/data";
import { FAULT_PART, PUMP_PART_INFO, type PumpPartId } from "@/lib/pump3d-data";
import type { PumpConditionSnapshot } from "@/lib/pump3d-scene";
import { useAppState, useMachine } from "@/lib/store";
import { pickTab, tabSearch } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const TABS = ["despiece", "cascada", "ficha", "prediccion"] as const;

export const Route = createFileRoute("/despiece")({
  validateSearch: tabSearch,
  head: () => ({
    meta: [
      { title: "Despiece y Cascada · PetroTwin" },
      {
        name: "description",
        content: "Vista explosionada, cascada de dependencias y ficha predictiva de cada máquina.",
      },
      { property: "og:title", content: "Despiece y Cascada · PetroTwin" },
      {
        property: "og:description",
        content: "Vista explosionada, cascada de dependencias y ficha predictiva de cada máquina.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Despiece,
});

// Las lecturas de la simulación solo deben actualizar los medidores.
function createConditionFeed() {
  let snapshot: PumpConditionSnapshot = { vib: 7.6, tempBearing: 80, tempMotor: 82 };
  const listeners = new Set<() => void>();
  return {
    read: () => snapshot,
    publish(next: PumpConditionSnapshot) {
      snapshot = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function LiveFaultMeters({
  condition,
  ...props
}: Omit<ComponentProps<typeof PumpFaultMetersCard>, "condition"> & {
  condition: ReturnType<typeof createConditionFeed>;
}) {
  const snapshot = useSyncExternalStore(condition.subscribe, condition.read, condition.read);
  return <PumpFaultMetersCard {...props} condition={snapshot} />;
}

function Despiece() {
  const tab = pickTab(Route.useSearch().tab, TABS);
  const navigate = Route.useNavigate();
  const m = useMachine();
  const { openProviders, selectedPartId, setSelectedPartId } = useAppState();
  const { reports, openCount, addReport, advanceReport, deleteReport } = useFaultReports();

  const [focusRequest, setFocusRequest] = useState<{ partId: PumpPartId; seq: number } | null>(
    null,
  );
  const [condition] = useState(createConditionFeed);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportDefaultPart, setReportDefaultPart] = useState<PumpPartId>(FAULT_PART);
  const [reportsListOpen, setReportsListOpen] = useState(false);
  const [createdFolio, setCreatedFolio] = useState<string | null>(null);

  const selectedInfo = selectedPartId ? PUMP_PART_INFO[selectedPartId] : null;

  const focusPartInViewer = (partId: PumpPartId) => {
    setSelectedPartId(partId);
    setFocusRequest((prev) => ({ partId, seq: (prev?.seq ?? 0) + 1 }));
    if (tab !== "despiece") {
      navigate({ search: { tab: "despiece" } });
    }
  };

  const handleSelectFromGrid = (id: PumpPartId | null) => {
    setSelectedPartId(id);
    if (id) {
      setFocusRequest((prev) => ({ partId: id, seq: (prev?.seq ?? 0) + 1 }));
    }
  };

  const openReportFor = (partId: PumpPartId) => {
    setReportDefaultPart(partId);
    setReportModalOpen(true);
  };

  return (
    <div>
      <PageHeader title={`${m.name}`} subtitle={`${m.ref} · ${m.location}`}>
        <div className="flex items-center gap-2">
          <HealthBadge value={m.health} />
          <Button size="sm" variant="outline" onClick={() => setReportsListOpen(true)}>
            Reportes
            <span className="ml-1 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
              {openCount}
            </span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => openProviders(selectedInfo ? selectedInfo.title : m.name)}
          >
            <Sparkles className="size-4" /> Proveedores IA
          </Button>
        </div>
      </PageHeader>
      <div className="px-6">
        <SubTabs
          value={tab}
          onChange={(t) => navigate({ search: { tab: t } })}
          tabs={[
            { id: "despiece", label: "Despiece" },
            { id: "cascada", label: "Cascada de Dependencias" },
            { id: "ficha", label: "Ficha Técnica" },
            { id: "prediccion", label: "Predicción" },
          ]}
        />
      </div>

      {tab === "despiece" ? (
        <div className="space-y-5 p-6">
          <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
            <div className="min-w-0 space-y-4">
              <Pump3DViewer
                selectedPartId={selectedPartId}
                onSelectPart={setSelectedPartId}
                focusRequest={focusRequest}
                initialExploded={true}
                height={470}
                onConditionChange={condition.publish}
              />
              <PumpPartsGridSelector
                selectedPartId={selectedPartId}
                onSelectPart={handleSelectFromGrid}
              />
            </div>

            <aside className="space-y-4">
              <LossCounter perHour={m.lossPerHour} />
              <LiveFaultMeters
                condition={condition}
                openReportsCount={openCount}
                onFocusBearing={() => focusPartInViewer(FAULT_PART)}
                onOpenReportModal={openReportFor}
                onOpenReportsList={() => {
                  setCreatedFolio(null);
                  setReportsListOpen(true);
                }}
              />
              <PumpPartSummaryCard
                selectedPartId={selectedPartId}
                onFocusPart={focusPartInViewer}
                onOpenReportModal={openReportFor}
                onOpenProviders={openProviders}
              />
            </aside>
          </div>

          <PumpPartFullDetailsGrid selectedPartId={selectedPartId} />
        </div>
      ) : (
        <div className="grid items-start gap-5 p-6 lg:grid-cols-[3fr_2fr]">
          <div className="min-w-0 space-y-5">
            {tab === "cascada" && <Cascade m={m} />}
            {tab === "ficha" && <Ficha m={m} />}
            {tab === "prediccion" && <Prediccion m={m} />}
          </div>
          <aside className="space-y-4">
            <LossCounter perHour={m.lossPerHour} />
            <LiveFaultMeters
              condition={condition}
              openReportsCount={openCount}
              onFocusBearing={() => focusPartInViewer(FAULT_PART)}
              onOpenReportModal={openReportFor}
              onOpenReportsList={() => {
                setCreatedFolio(null);
                setReportsListOpen(true);
              }}
            />
            <PumpPartSummaryCard
              selectedPartId={selectedPartId}
              onFocusPart={focusPartInViewer}
              onOpenReportModal={openReportFor}
              onOpenProviders={openProviders}
            />
          </aside>
        </div>
      )}

      <CreateFaultReportDialog
        open={reportModalOpen}
        onOpenChange={setReportModalOpen}
        defaultPartId={reportDefaultPart}
        onCreated={(input) => {
          const created = addReport(input);
          setCreatedFolio(created.folio);
          setReportsListOpen(true);
          return created;
        }}
      />

      <FaultReportsListDialog
        open={reportsListOpen}
        onOpenChange={setReportsListOpen}
        reports={reports}
        initialFolio={createdFolio}
        onAdvance={advanceReport}
        onDelete={deleteReport}
        onFocusPart={focusPartInViewer}
      />
    </div>
  );
}

function LossCounter({ perHour }: { perHour: number }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const base = perHour * 6.5;
  const total = base + (perHour / 3600) * secs;
  return (
    <div
      className={cn("rounded-lg border p-4", perHour > 0 ? "border-crit/30 bg-crit/5" : "bg-card")}
    >
      <SectionTitle hint="tiempo real">Pérdida por demora</SectionTitle>
      <div
        className={cn(
          "font-mono text-3xl font-semibold tabular-nums",
          perHour > 0 ? "text-crit" : "text-ok",
        )}
      >
        {perHour > 0 ? fmtMoney(total) : "$0"}
      </div>
      <div className="mt-1 font-mono text-xs text-muted-foreground">
        {perHour > 0 ? `${fmtMoney(perHour)}/hora · degradada hace 6.5 h` : "Operación normal"}
      </div>
    </div>
  );
}

function Cascade({ m }: { m: Machine }) {
  const byId = Object.fromEntries(m.nodes.map((n) => [n.id, n]));
  const color = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };
  const [open, setOpen] = useState(true);
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border bg-card dot-grid">
        <div className="border-b bg-card px-4 py-2 font-mono text-xs uppercase">
          {m.name} — Cascada
        </div>
        <svg viewBox="0 0 800 260" className="min-w-[640px]">
          {m.edges.map((e, i) => {
            const a = byId[e.from],
              b = byId[e.to];
            if (!a || !b) return null;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={e.critical ? "var(--crit)" : "var(--foreground)"}
                strokeWidth={e.critical ? 2.5 : 1.2}
                strokeDasharray={e.critical ? "6 4" : undefined}
                markerEnd="url(#arr)"
              />
            );
          })}
          <defs>
            <marker
              id="arr"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 0L10 5L0 10z" fill="currentColor" />
            </marker>
          </defs>
          {m.nodes.map((n) => (
            <g key={n.id} transform={`translate(${n.x},${n.y})`}>
              {n.kind === "alert" ? (
                <path
                  d="M0 -20L20 16H-20Z"
                  fill="var(--card)"
                  stroke={color[n.health]}
                  strokeWidth="2"
                />
              ) : n.kind === "target" ? (
                <path
                  d="M0-20 6-6 20-6 9 3 13 18 0 9-13 18-9 3-20-6-6-6Z"
                  fill="var(--card)"
                  stroke={color[n.health]}
                  strokeWidth="2"
                />
              ) : (
                <circle r="18" fill="var(--card)" stroke={color[n.health]} strokeWidth="2" />
              )}
              <text y="40" textAnchor="middle" className="fill-foreground font-mono text-[11px]">
                {n.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <button
          className="flex items-center gap-1 text-sm font-semibold"
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} CASCADA
          (Expandible)
        </button>
        {open && (
          <ul className="mt-2 ml-2 space-y-1 border-l pl-4 font-mono text-xs">
            {m.nodes.map((n, i) => (
              <li
                key={n.id}
                style={{ marginLeft: Math.min(i, 3) * 12 }}
                className="flex items-center gap-2"
              >
                {n.kind === "alert" ? (
                  <Triangle className="size-3" />
                ) : n.kind === "target" ? (
                  <Star className="size-3" />
                ) : (
                  <Circle className="size-3" />
                )}
                <span>{n.label}</span>
                <HealthBadge health={n.health} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Ficha({ m }: { m: Machine }) {
  const rows: [string, React.ReactNode][] = [
    [
      "Referencia",
      <a
        href={`https://www.google.com/search?q=${encodeURIComponent(m.ref)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-primary hover:underline"
      >
        {m.ref}
        <ExternalLink className="size-3" />
      </a>,
    ],
    ["Nombre", m.name],
    ["Ubicación en planta", m.location],
    ["Máquinas similares", `${m.similar} en flota`],
    ["Estado", <HealthBadge value={m.health} />],
    ["Último mantenimiento", m.lastMaintenance],
    [
      "Material de repuesto",
      <span className="flex items-center gap-2">
        <Link to="/inventario" className="text-primary hover:underline">
          {m.spareRef}
        </Link>
        <HealthBadge health={m.spareStatus} />
      </span>,
    ],
    ["Proveedor asignado", m.supplier],
    ["Ubicación en bodega", m.warehouse],
    ["Reposición / reparación", `${m.etaHours} h estimadas`],
  ];
  return (
    <div className="rounded-lg border bg-card">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-4 border-b px-4 py-2.5 text-sm last:border-0"
        >
          <span className="text-muted-foreground">{k}</span>
          <span className="min-w-0 font-mono text-xs leading-6">{v}</span>
        </div>
      ))}
    </div>
  );
}

function Prediccion({ m }: { m: Machine }) {
  const months = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const data = m.monthlyConsumption.map((v, i) => ({ mes: months[i] ?? "", v }));
  const similar = machines.filter((x) => x.type === m.type && x.id !== m.id);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-xs text-muted-foreground">Modelo activo</div>
          <div className="mt-1 font-mono font-semibold">{m.model}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-xs text-muted-foreground">Falla estimada en</div>
          <div
            className={cn(
              "mt-1 font-mono text-xl font-semibold",
              m.health < 50 ? "text-crit" : "text-ok",
            )}
          >
            {Math.round(m.health * 2.3)} h
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-xs text-muted-foreground">Confianza</div>
          <div className="mt-1 font-mono text-xl font-semibold">91.4%</div>
        </div>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <SectionTitle hint="unidades / mes">Consumo de material · {m.spareRef}</SectionTitle>
        <div className="h-48">
          <ResponsiveContainer>
            <BarChart data={data}>
              <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={11} />
              <Tooltip />
              <Bar dataKey="v" name="Consumo" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {similar.length > 0 && (
        <div className="rounded-lg border bg-card p-4 text-sm">
          <SectionTitle>Equipos similares</SectionTitle>
          {similar.map((s) => (
            <div key={s.id} className="flex justify-between py-1">
              <span>{s.name}</span>
              <HealthBadge value={s.health} label="" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
