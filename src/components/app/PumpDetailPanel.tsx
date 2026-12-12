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
import { FAULT_PART, PUMP_PART_INFO, PUMP_PARTS_ORDER, type PumpPartId } from "@/lib/pump3d-data";
import type { PumpConditionSnapshot } from "@/lib/pump3d-scene";
import { cn } from "@/lib/utils";

export interface PumpDetailPanelProps {
  selectedPartId: PumpPartId | null;
  onSelectPart: (id: PumpPartId | null, opts?: { focus?: boolean }) => void;
  onFocusPart: (id: PumpPartId) => void;
  onOpenReportModal: (partId: PumpPartId) => void;
  onOpenReportsList: () => void;
  onOpenProviders: (context: string) => void;
  openReportsCount: number;
  condition: PumpConditionSnapshot;
}

export function PumpDetailPanel({
  selectedPartId,
  onSelectPart,
  onFocusPart,
  onOpenReportModal,
  onOpenReportsList,
  onOpenProviders,
  openReportsCount,
  condition,
}: PumpDetailPanelProps) {
  const info = selectedPartId ? PUMP_PART_INFO[selectedPartId] : null;
  const isFault = selectedPartId === FAULT_PART;
  const vibPct = Math.min(100, Math.max(0, (condition.vib / 12) * 100));
  const tempPct = Math.min(100, Math.max(0, ((condition.tempBearing - 20) / 80) * 100));

  return (
    <div className="space-y-4">
      {/* Tarjeta de alerta activa (traspaso completo de model-3d) */}
      <div className="rounded-lg border border-crit/40 bg-crit/5 p-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 animate-pulse text-crit" />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-crit">Falla simulada activa</div>
            <div className="text-xs text-muted-foreground">
              Rodamiento del eje · Escenario ficticio de capacitación
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Vibración del rodamiento (sim.)</span>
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
              <span className="text-muted-foreground">Temp. del alojamiento (sim.)</span>
              <strong className="font-mono text-foreground">
                {Math.round(condition.tempBearing)} °C
              </strong>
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
          Síntomas simulados (vibración y temperatura elevadas). No es un diagnóstico de un equipo
          real; toda intervención corresponde a personal autorizado.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => {
              onSelectPart(FAULT_PART, { focus: true });
              onFocusPart(FAULT_PART);
            }}
          >
            <Crosshair className="size-3.5" /> Enfocar rodamiento
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onOpenReportModal(FAULT_PART)}
          >
            Reportar esta falla
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onOpenReportsList}
            className="ml-auto"
          >
            Reportes
            <span className="ml-1 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
              {openReportsCount}
            </span>
          </Button>
        </div>
      </div>

      {/* Listado interactivo de las 13 piezas del modelo 3D */}
      <div className="rounded-lg border bg-card p-4">
        <SectionTitle hint="13 piezas 3D">Componentes del modelo BS-2950</SectionTitle>
        <div className="mb-3">
          <Select
            value={selectedPartId ?? "__none__"}
            onValueChange={(v) => {
              if (v === "__none__") onSelectPart(null);
              else {
                const pid = v as PumpPartId;
                onSelectPart(pid, { focus: true });
                onFocusPart(pid);
              }
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="— Selecciona una pieza —" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">— Bomba completa (sin selección) —</SelectItem>
              {PUMP_PARTS_ORDER.map((id) => (
                <SelectItem key={id} value={id}>
                  {PUMP_PART_INFO[id].title}
                  {id === FAULT_PART ? " · FALLA" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
          {PUMP_PARTS_ORDER.map((id) => {
            const p = PUMP_PART_INFO[id];
            const active = selectedPartId === id;
            const partFault = id === FAULT_PART;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPart(id, { focus: true });
                    onFocusPart(id);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted",
                    active && "bg-accent font-medium text-accent-foreground",
                  )}
                >
                  <span className="min-w-0 truncate">{p.title}</span>
                  {partFault ? (
                    <span className="shrink-0 rounded-full border border-crit/40 bg-crit/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-crit">
                      FALLA
                    </span>
                  ) : (
                    <HealthBadge value={p.health} label="" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Cuadro completo de la pieza seleccionada */}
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
          <h3 className="text-base font-semibold">{info ? info.title : "Bomba completa"}</h3>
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
            : "Haz clic en cualquier pieza del modelo 3D o selecciónala en la lista para enfocarla y ver su ficha técnica, documentación, proveedores y antecedentes."}
        </p>

        {/* Falla simulada */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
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

        {/* Ficha técnica */}
        {info && (
          <div className="mt-4">
            <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ficha técnica
            </div>
            <dl className="divide-y rounded-md border bg-muted/20">
              {info.specs.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs"
                >
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-mono font-medium text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Documentación */}
        {info && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <FileText className="size-3.5" /> Documentación
            </div>
            {info.docs && info.docs.length > 0 ? (
              <ul className="space-y-1.5 text-xs">
                {info.docs.map((d) => (
                  <li key={d.titulo} className="rounded-md border bg-muted/20 px-2.5 py-2">
                    {d.url ? (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        {d.titulo} <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span className="font-medium text-foreground">{d.titulo}</span>
                    )}
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{d.tipo}</div>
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
        )}

        {/* Precio y proveedores */}
        {info && (
          <div className="mt-4">
            <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Precio y proveedores
            </div>
            {info.commerce && info.commerce.length > 0 ? (
              <div className="space-y-2">
                {info.commerce.map((c) => (
                  <div key={c.nombre} className="rounded-md border bg-muted/20 p-2.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <strong className="text-foreground">{c.nombre}</strong>
                      <span className="shrink-0 font-mono font-bold text-ok">{c.precio}</span>
                    </div>
                    <div className="mt-1 text-foreground/90">{c.ref}</div>
                    <div className="mt-1 text-[11px] text-muted-foreground">{c.precioNota}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      <b className="text-foreground/80">Disponibilidad:</b> {c.disponibilidad}
                    </div>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Ver fuente verificable <ExternalLink className="size-3" />
                    </a>
                  </div>
                ))}
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Consulta web: 11 dic 2026. Precios públicos en COP, sujetos a cambio; confirmar
                  precio, marca y stock con el proveedor antes de comprar.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Sin información comercial verificada cargada para esta pieza. En esta demo, los
                precios respaldados con fuente pública son los del rodamiento 6206 (ver la pieza
                «Rodamiento del eje»).
              </p>
            )}
          </div>
        )}

        {/* Historial de mantenimiento */}
        {info && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <History className="size-3.5" /> Historial de mantenimiento
              <span className="rounded-full border border-amber-500/45 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                SIMULADO
              </span>
            </div>
            {info.history && info.history.length > 0 ? (
              <ul className="space-y-2 border-l-2 border-primary/30 pl-3 text-xs">
                {info.history.map((h, i) => (
                  <li key={`${h.fecha}-${i}`}>
                    <div className="font-mono text-[11px] font-semibold text-primary">
                      {h.fecha}
                    </div>
                    <div className="font-medium text-foreground">{h.evento}</div>
                    <div className="text-muted-foreground">{h.detalle}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                Sin historial de mantenimiento simulado cargado para esta pieza.
              </p>
            )}
          </div>
        )}

        {/* Nota IOI */}
        <p className="mt-4 border-t border-dashed pt-3 text-[11px] leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Separación de datos (IOI):</strong> la condición, el
          historial y los reportes de ejemplo son <b className="text-foreground">simulados</b>. Los
          precios, proveedores y la ficha del rodamiento SKF 6206-2RS1 provienen de fuentes públicas
          verificables enlazadas en cada ficha; confirmar precio y stock antes de comprar.
        </p>

        {/* Acciones de la pieza */}
        <div className="mt-3 flex flex-col gap-2">
          {info && (
            <Button type="button" size="sm" variant="outline" onClick={() => onFocusPart(info.id)}>
              <Crosshair className="size-3.5" /> Enfocar pieza en el modelo
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onOpenReportModal(info?.id ?? FAULT_PART)}
            >
              Reportar falla
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenProviders(info ? info.title : "Bomba BS-2950")}
            >
              <Sparkles className="size-3.5" /> Cotizar con IA
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
