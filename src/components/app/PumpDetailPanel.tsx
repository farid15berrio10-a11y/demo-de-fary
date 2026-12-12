import {
  AlertTriangle,
  Crosshair,
  ExternalLink,
  FileText,
  History,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { HealthBadge, SectionTitle } from "@/components/app/Health";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModel } from "@/lib/model-catalog";
import { FAULT_PART, type PumpPartId } from "@/lib/pump3d-data";
import type { PumpConditionSnapshot } from "@/lib/pump3d-scene";
import { cn } from "@/lib/utils";

export function PumpFaultMetersCard({
  condition,
  openReportsCount,
  onFocusBearing,
  onOpenReportModal,
  onOpenReportsList,
}: {
  condition: PumpConditionSnapshot;
  openReportsCount: number;
  onFocusBearing: () => void;
  onOpenReportModal: (partId: PumpPartId) => void;
  onOpenReportsList: () => void;
}) {
  const model = useModel();
  const motor = model.ref === "ACT-012";
  const temp = motor ? condition.tempMotor : condition.tempBearing;
  const vibPct = Math.min(100, Math.max(0, (condition.vib / 12) * 100));
  const tempPct = Math.min(100, Math.max(0, ((temp - 20) / 80) * 100));

  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        motor ? "border-ok/40 bg-ok/5" : "border-crit/40 bg-crit/5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          {!motor && <AlertTriangle className="mt-0.5 size-4 shrink-0 animate-pulse text-crit" />}
          <div>
            <div className={cn("text-sm font-semibold", motor ? "text-ok" : "text-crit")}>
              {motor ? "Sin falla simulada activa" : "Falla simulada activa"}
            </div>
            <div className="text-xs text-muted-foreground">
              {motor
                ? "Motor ACT-012 · Operación simulada normal"
                : `Rodamiento del eje · ${model.ref}`}
            </div>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onOpenReportsList}
          className="h-7 px-2 text-xs"
        >
          Reportes
          <span className="ml-1 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            {openReportsCount}
          </span>
        </Button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Vibración (sim.)</span>
            <strong className="font-mono text-foreground">
              {condition.vib.toFixed(1).replace(".", ",")} mm/s
            </strong>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500 transition-all duration-300"
              style={{ width: `${vibPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {motor ? "Temp. motor (sim.)" : "Temp. alojamiento (sim.)"}
            </span>
            <strong className="font-mono text-foreground">{Math.round(temp)} °C</strong>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-orange-500 to-red-500 transition-all duration-300"
              style={{ width: `${tempPct}%` }}
            />
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
        {motor
          ? "La alerta del conjunto corresponde al rodamiento de la bomba ACT-014."
          : "Vibración y temperatura elevadas en el escenario de capacitación. Las lecturas son simuladas."}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={motor ? "default" : "destructive"}
          onClick={onFocusBearing}
        >
          <Crosshair className="size-3.5" /> {motor ? "Enfocar motor" : "Enfocar rodamiento"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onOpenReportModal(model.primary)}
        >
          {motor ? "Reportar falla del motor" : "Reportar esta falla"}
        </Button>
      </div>
    </div>
  );
}

export function PumpPartsGridSelector({
  selectedPartId,
  onSelectPart,
}: {
  selectedPartId: PumpPartId | null;
  onSelectPart: (id: PumpPartId | null) => void;
}) {
  const model = useModel();
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SectionTitle hint={`${model.parts.length} piezas del modelo 3D`}>
          Selector rápido de componentes
        </SectionTitle>
        <div className="w-full sm:w-64">
          <Select
            value={selectedPartId ?? "__none__"}
            onValueChange={(v) => onSelectPart(v === "__none__" ? null : (v as PumpPartId))}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="— Selecciona una pieza —" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">— Equipo completo (sin selección) —</SelectItem>
              {model.parts.map((id) => (
                <SelectItem key={id} value={id}>
                  {model.info[id].title}
                  {id === FAULT_PART ? " · FALLA" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-4">
        {model.parts.map((id) => {
          const p = model.info[id];
          const active = selectedPartId === id;
          const partFault = id === FAULT_PART;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPart(id)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted",
                active
                  ? "border-primary bg-accent font-medium text-accent-foreground"
                  : partFault
                    ? "border-crit/40 bg-crit/5"
                    : "border-border bg-background/50",
              )}
            >
              <span className="min-w-0 truncate">{p.title}</span>
              {partFault ? (
                <span className="shrink-0 rounded bg-crit/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-crit">
                  FALLA
                </span>
              ) : (
                <HealthBadge value={p.health} label="" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PumpPartSummaryCard({
  selectedPartId,
  onFocusPart,
  onOpenReportModal,
  onOpenProviders,
}: {
  selectedPartId: PumpPartId | null;
  onFocusPart: (id: PumpPartId) => void;
  onOpenReportModal: (partId: PumpPartId) => void;
  onOpenProviders: (context: string) => void;
}) {
  const model = useModel();
  const info = selectedPartId ? model.info[selectedPartId] : null;
  const isFault = selectedPartId === FAULT_PART;

  return (
    <div className="rounded-lg border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
          Pieza seleccionada
        </span>
        <span className="rounded-full border border-amber-500/45 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700">
          DEMO · DATOS SIMULADOS
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">{info ? info.title : "Equipo completo"}</h3>
        <span
          className={cn(
            "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
            !info
              ? "border-border bg-muted text-muted-foreground"
              : isFault
                ? "animate-pulse border-crit/50 bg-crit/10 text-crit"
                : "border-ok/40 bg-ok/10 text-ok",
          )}
        >
          {!info ? "Sin selección" : isFault ? "FALLA SIMULADA ACTIVA" : "Sin falla simulada"}
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {info
          ? info.desc
          : "Haz clic en cualquier pieza del modelo 3D o en el selector de componentes para enfocarla y ver su ficha técnica, documentación, proveedores y antecedentes."}
      </p>

      <div className="mt-3">
        <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <ShieldAlert className="size-3.5" /> Falla simulada
        </div>
        <p
          className={cn(
            "border-l-2 pl-2.5 text-xs leading-relaxed",
            isFault
              ? "border-crit bg-crit/5 py-1.5 pr-2 text-crit"
              : "border-border text-muted-foreground",
          )}
        >
          {info
            ? (info.fault ?? "Sin falla simulada asignada en este escenario de capacitación.")
            : "Selecciona una pieza del modelo 3D."}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {info && (
          <Button type="button" size="sm" variant="outline" onClick={() => onFocusPart(info.id)}>
            <Crosshair className="size-3.5" /> Enfocar en 3D
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onOpenReportModal(info?.id ?? model.primary)}
        >
          Reportar falla
        </Button>
        <Button
          type="button"
          size="sm"
          className="ml-auto"
          onClick={() => onOpenProviders(info ? info.title : model.ref)}
        >
          <Sparkles className="size-3.5" /> Cotizar con IA
        </Button>
      </div>
    </div>
  );
}

export function PumpPartFullDetailsGrid({ selectedPartId }: { selectedPartId: PumpPartId | null }) {
  const model = useModel();
  const info = selectedPartId ? model.info[selectedPartId] : null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Columna 1: Ficha técnica + Documentación */}
      <div className="space-y-5">
        <div className="rounded-lg border bg-card p-5">
          <SectionTitle hint={info ? info.title : "General"}>
            Ficha técnica de la pieza
          </SectionTitle>
          {info ? (
            <dl className="grid gap-2 sm:grid-cols-2">
              {info.specs.map(([k, v]) => (
                <div key={k} className="rounded-md border bg-muted/20 px-3 py-2">
                  <dt className="text-[11px] text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs text-muted-foreground">
              Selecciona una de las {model.parts.length} piezas en el modelo 3D o en la barra de
              componentes para ver sus especificaciones técnicas.
            </p>
          )}
        </div>

        <div className="rounded-lg border bg-card p-5">
          <div className="mb-3 flex items-center gap-1.5">
            <FileText className="size-4 text-primary" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Documentación
            </h2>
          </div>
          {info?.docs && info.docs.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {info.docs.map((d) => (
                <li key={d.titulo} className="rounded-md border bg-muted/20 p-3 text-xs">
                  {d.url ? (
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      {d.titulo} <ExternalLink className="size-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="font-medium text-foreground">{d.titulo}</span>
                  )}
                  <div className="mt-1 text-[11px] text-muted-foreground">{d.tipo}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">
              Sin documentación externa cargada. Documento interno: manual de la pieza (SIMULADO,
              sin archivo en esta demo).
            </p>
          )}
        </div>
      </div>

      {/* Columna 2: Precio y proveedores + Historial + Nota IOI */}
      <div className="space-y-5">
        <div className="rounded-lg border bg-card p-5">
          <SectionTitle hint="Fuentes públicas COP">Precio y proveedores</SectionTitle>
          {info?.commerce && info.commerce.length > 0 ? (
            <div className="space-y-2.5">
              {info.commerce.map((c) => (
                <div key={c.nombre} className="rounded-md border bg-muted/20 p-3 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <strong className="text-foreground">{c.nombre}</strong>
                    <span className="shrink-0 font-mono font-bold text-ok">{c.precio}</span>
                  </div>
                  <div className="mt-1 text-foreground/90">{c.ref}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{c.precioNota}</div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      <b className="text-foreground/80">Disponibilidad:</b> {c.disponibilidad}
                    </span>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Ver fuente verificable <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              ))}
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Referencias del modelo original en COP. Confirma precio, marca y disponibilidad con
                el proveedor.
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No hay precios publicados en la ficha de esta pieza.
            </p>
          )}
        </div>

        <div className="rounded-lg border bg-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <History className="size-4 text-primary" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Historial de mantenimiento
            </h2>
            <span className="rounded-full border border-amber-500/45 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700">
              SIMULADO
            </span>
          </div>
          {info?.history && info.history.length > 0 ? (
            <ul className="grid gap-2.5 border-l-2 border-primary/30 pl-3 text-xs sm:grid-cols-2">
              {info.history.map((h, i) => (
                <li key={`${h.fecha}-${i}`} className="rounded-md border bg-muted/20 p-2.5">
                  <div className="font-mono text-[11px] font-semibold text-primary">{h.fecha}</div>
                  <div className="mt-0.5 font-medium text-foreground">{h.evento}</div>
                  <div className="mt-0.5 text-muted-foreground">{h.detalle}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">
              Sin historial de mantenimiento simulado cargado para esta pieza.
            </p>
          )}

          <p className="mt-4 border-t border-dashed pt-3 text-[11px] leading-relaxed text-muted-foreground">
            La condición, el historial y los reportes de ejemplo son simulados. Las publicaciones
            enlazadas son referencias comerciales y no acreditan compatibilidad.
            {model.ref !== "BS-2950" && (
              <a
                className="ml-1 text-primary underline"
                href="https://github.com/farid15berrio10-a11y/model-3d/blob/a6a2ef3/docs/FUENTES-Y-DATOS.md"
                target="_blank"
                rel="noreferrer"
              >
                Fuentes del modelo ACT
              </a>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
