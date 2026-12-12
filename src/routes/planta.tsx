import { ModelPicker } from "@/components/app/ModelPicker";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight } from "lucide-react";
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
import { FAULT_PART } from "@/lib/pump3d-data";
import { useAppState, useMachine } from "@/lib/store";
import { pickTab, tabSearch } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const TABS = ["2d", "telemetria"] as const;

export const Route = createFileRoute("/planta")({
  validateSearch: tabSearch,
  head: () => ({
    meta: [
      { title: "Explorador de Planta · PetroTwin" },
      { name: "description", content: "Gemelo visual 2D de la planta con alertas en tiempo real." },
      { property: "og:title", content: "Explorador de Planta · PetroTwin" },
      {
        property: "og:description",
        content: "Gemelo visual 2D de la planta con alertas en tiempo real.",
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
  const { plantId, setPlantId, setMachineId, setSelectedPartId } = useAppState();
  const m = useMachine();
  const fleet = machines.filter((x) => x.plantId === plantId);
  const motor = m.components.find((c) => c.part === "motor");
  const isCritical = healthOf(m.health) === "crit";
  const isWarning = healthOf(m.health) === "warn";

  const openDespiece = () => {
    if (m.ref === "BS-2950" || isCritical) {
      setSelectedPartId(FAULT_PART);
    }
    go({ to: "/despiece" });
  };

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
        <Button
          size="sm"
          className="ml-auto"
          variant={isCritical ? "destructive" : "default"}
          onClick={openDespiece}
        >
          Inspección y despiece <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="px-6 pt-4">
        <ModelPicker />
      </div>
      <div className="px-6 pt-2">
        <SubTabs
          value={tab}
          onChange={(t) => navigate({ search: { tab: t } })}
          tabs={[
            { id: "2d", label: "Esquema 2D" },
            { id: "telemetria", label: "Telemetría" },
          ]}
        />
      </div>

      <div className="px-6 py-5">
        {tab === "2d" && (
          <div className="rounded-lg border bg-card p-6 dot-grid">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Diagrama 2D interactivo · {m.location}
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                Haz clic sobre el equipo para abrir{" "}
                <b className="text-foreground">Despiece y Cascada</b>
              </span>
            </div>

            <div className="grid items-center gap-6 lg:grid-cols-[1fr_2.2fr_1fr]">
              <div className="hidden rounded-md border bg-card/80 p-4 text-center lg:block">
                {m.type === "Motor" ? (
                  <div className="grid h-28 place-items-center font-mono text-lg">
                    400 V · 60 Hz
                  </div>
                ) : (
                  <TankSchematic className="mx-auto h-28 w-full text-muted-foreground/50" />
                )}
                <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {m.type === "Motor" ? "Alimentación simulada" : "Succión / Tanque previo"}
                </div>
              </div>

              <button
                type="button"
                onClick={openDespiece}
                className={cn(
                  "group relative flex flex-col items-center rounded-xl border-2 bg-card p-6 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg",
                  isCritical
                    ? "border-crit bg-crit/5 shadow-sm shadow-crit/15"
                    : isWarning
                      ? "border-warn/60 bg-warn/5"
                      : "border-border hover:border-primary/50",
                )}
              >
                {isCritical && (
                  <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-crit/50 bg-crit/10 px-3 py-2 text-crit">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                      <AlertTriangle className="size-4 animate-pulse" />
                      ERROR ACTIVO ·{" "}
                      {m.ref === "BS-2950" || m.ref === "ACT-014"
                        ? "RODAMIENTO SKF 6206-2RS1"
                        : "FALLA CRÍTICA"}
                    </span>
                    <span className="font-mono text-xs font-semibold">Salud: {m.health}%</span>
                  </div>
                )}

                <div className="relative w-full max-w-lg py-2 text-foreground">
                  {m.type === "Bomba" ? (
                    <PumpSchematic
                      className="w-full"
                      bearingClass={cn(
                        isCritical
                          ? "animate-pulse fill-crit/45 text-crit"
                          : isWarning
                            ? "fill-warn/35 text-warn"
                            : "",
                      )}
                      motorClass={cn(
                        motor && healthOf(motor.health) === "crit"
                          ? "fill-crit/20 text-crit"
                          : motor && healthOf(motor.health) === "warn"
                            ? "fill-warn/25 text-warn"
                            : "",
                      )}
                    />
                  ) : (
                    <MachineIcon
                      type={m.type}
                      className="mx-auto h-40 w-full"
                      faultActive={isCritical}
                    />
                  )}

                  {isCritical && (
                    <span className="absolute top-1/2 left-[40%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-crit bg-crit px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow">
                      ERROR
                    </span>
                  )}
                </div>

                <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div>
                    <div className="text-sm font-semibold">{m.name}</div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {m.ref} ·{" "}
                      {isCritical ? "Falla detectada en modelo 2D" : "Estado operativo monitoreado"}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                      isCritical
                        ? "bg-crit text-white group-hover:bg-crit/90"
                        : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
                    )}
                  >
                    Abrir Despiece y Cascada <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </button>

              <div className="hidden rounded-md border bg-card/80 p-4 text-center lg:block">
                {m.type === "Motor" ? (
                  <PumpSchematic className="mx-auto h-28 w-full text-muted-foreground/50" />
                ) : (
                  <ExchangerSchematic className="mx-auto h-28 w-full text-muted-foreground/50" />
                )}
                <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {m.type === "Motor" ? "Bomba ACT-014" : "Descarga / Intercambiador"}
                </div>
              </div>
            </div>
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
            {fleet.map((x) => {
              const xCrit = healthOf(x.health) === "crit";
              return (
                <button
                  key={x.id}
                  onClick={() => setMachineId(x.id)}
                  className={cn(
                    "w-52 shrink-0 rounded-lg border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                    xCrit && "border-crit/60 bg-crit/5",
                    x.id === m.id && "ring-2 ring-primary",
                  )}
                >
                  <MachineIcon
                    type={x.type}
                    className="h-16 w-full text-muted-foreground"
                    faultActive={xCrit}
                  />
                  <div className="mt-2 truncate text-xs font-medium">{x.name}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">{x.ref}</span>
                    <HealthBadge value={x.health} label="" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
