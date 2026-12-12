import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Pump3DViewer } from "@/components/app/Pump3DViewer";
import { HealthBadge, SectionTitle, healthText } from "@/components/app/Health";
import { SubTabs } from "@/components/app/SubTabs";
import {
  ExchangerSchematic,
  MachineIcon,
  PumpSchematic,
  TankSchematic,
} from "@/components/app/Schematics";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { fmtMoney, healthOf, machines, plants } from "@/lib/data";
import { PUMP_PART_INFO } from "@/lib/pump3d-data";
import { useAppState, useMachine } from "@/lib/store";
import { pickTab, tabSearch } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const TABS = ["3d", "2d", "telemetria"] as const;

export const Route = createFileRoute("/planta")({
  validateSearch: tabSearch,
  head: () => ({
    meta: [
      { title: "Explorador de Planta · PetroTwin" },
      {
        name: "description",
        content: "Gemelo visual de la planta con salud de cada máquina en tiempo real.",
      },
      { property: "og:title", content: "Explorador de Planta · PetroTwin" },
      {
        property: "og:description",
        content: "Gemelo visual de la planta con salud de cada máquina en tiempo real.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Explorer,
});

function Explorer() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const tab = pickTab(search.tab, TABS);
  const { plantId, setPlantId, setMachineId, selectedPartId, setSelectedPartId } = useAppState();
  const m = useMachine();
  const fleet = machines.filter((x) => x.plantId === plantId);
  const motor = m.components.find((c) => c.part === "motor");
  const openDespiece = () => go({ to: "/despiece" });
  const selectedPart = selectedPartId ? PUMP_PART_INFO[selectedPartId] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b bg-card px-6 py-4">
        <Select value={plantId} onValueChange={setPlantId}>
          <SelectTrigger className="w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {plants.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="min-w-0 rounded-md border bg-muted px-3 py-1.5">
          <div className="font-mono text-[10px] text-muted-foreground">{m.ref}</div>
          <div className="truncate text-sm font-semibold uppercase tracking-wide">{m.name}</div>
        </div>
        <HealthBadge value={m.health} />
        {m.lossPerHour > 0 && (
          <span className="font-mono text-xs text-crit">−{fmtMoney(m.lossPerHour)}/h</span>
        )}
        <Button size="sm" className="ml-auto" onClick={openDespiece}>
          Inspección y despiece <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="px-6 pt-2">
        <SubTabs
          value={tab}
          onChange={(t) => navigate({ search: { tab: t } })}
          tabs={[
            { id: "3d", label: "Modelo 3D" },
            { id: "2d", label: "Esquema 2D" },
            { id: "telemetria", label: "Telemetría" },
          ]}
        />
      </div>

      <div className="px-6 py-5">
        {tab === "3d" && (
          <div className="space-y-3">
            <Pump3DViewer
              selectedPartId={selectedPartId}
              onSelectPart={setSelectedPartId}
              height={460}
              machineRef={m.ref}
              machineName={m.name}
            />
            {selectedPart && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Pieza enfocada en visor 3D
                  </div>
                  <div className="font-medium">
                    {selectedPart.title}
                    {selectedPart.fault ? (
                      <span className="ml-2 rounded-full border border-crit/40 bg-crit/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-crit">
                        FALLA SIMULADA ACTIVA
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {selectedPart.desc}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={openDespiece}>
                  Ver ficha completa en Despiece <ArrowRight className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
        {tab === "2d" && (
          <div className="relative grid grid-cols-[1fr_2fr_1fr] items-center gap-6 rounded-lg border bg-card p-8">
            <TankSchematic className="text-muted-foreground/50" />
            <button onClick={openDespiece} className="relative text-foreground">
              <PumpSchematic
                motorClass={cn(
                  motor && healthOf(motor.health) === "crit"
                    ? "fill-crit/40 text-crit"
                    : motor && healthOf(motor.health) === "warn"
                      ? "fill-warn/40 text-warn"
                      : "",
                )}
              />
              {motor && (
                <span
                  className={cn(
                    "absolute -top-4 right-6 rounded border bg-card px-2 py-0.5 font-mono text-xs",
                    healthText[healthOf(motor.health)],
                  )}
                >
                  Salud: {motor.health}%
                </span>
              )}
            </button>
            <ExchangerSchematic className="text-muted-foreground/50" />
          </div>
        )}
        {tab === "telemetria" && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {m.telemetry.map((t) => (
              <div key={t.label} className="rounded-lg border bg-card p-4">
                <div className="text-xs text-muted-foreground">{t.label}</div>
                <div className={cn("mt-1 font-mono text-2xl font-semibold", healthText[t.health])}>
                  {t.value} <span className="text-sm text-muted-foreground">{t.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6">
          <SectionTitle hint={`${fleet.length} equipos`}>
            Flota · {plants.find((p) => p.id === plantId)?.name}
          </SectionTitle>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {fleet.map((x) => (
              <button
                key={x.id}
                onClick={() => setMachineId(x.id)}
                className={cn(
                  "w-52 shrink-0 rounded-lg border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                  x.id === m.id && "ring-2 ring-primary",
                )}
              >
                <MachineIcon type={x.type} className="h-16 w-full text-muted-foreground" />
                <div className="mt-2 truncate text-xs font-medium">{x.name}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-muted-foreground">{x.ref}</span>
                  <HealthBadge value={x.health} label="" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
