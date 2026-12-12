import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { FAULT_PART, PUMP_PART_INFO, type PumpPartId } from "@/lib/pump3d-data";
import type { PumpConditionSnapshot, PumpSceneController } from "@/lib/pump3d-scene";
import { cn } from "@/lib/utils";

export interface Pump3DViewerProps {
  selectedPartId: PumpPartId | null;
  onSelectPart?: (id: PumpPartId | null) => void;
  focusRequest?: { partId: PumpPartId; seq: number } | null;
  initialExploded?: boolean;
  height?: number;
  machineRef?: string;
  machineName?: string;
  onConditionChange?: (cond: PumpConditionSnapshot) => void;
  className?: string;
}

export function Pump3DViewer({
  selectedPartId,
  onSelectPart,
  focusRequest,
  initialExploded = false,
  height = 460,
  machineRef,
  machineName,
  onConditionChange,
  className,
}: Pump3DViewerProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const labelsHostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PumpSceneController | null>(null);

  const onSelectRef = useRef(onSelectPart);
  onSelectRef.current = onSelectPart;
  const onConditionRef = useRef(onConditionChange);
  onConditionRef.current = onConditionChange;

  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [exploded, setExploded] = useState(initialExploded);
  const [xray, setXray] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const container = canvasHostRef.current;
    const labelsContainer = labelsHostRef.current;
    if (!container || !labelsContainer) return;

    let active = true;
    let ctrl: PumpSceneController | null = null;

    import("@/lib/pump3d-scene")
      .then(({ mountPump3DScene }) => {
        if (!active) return;
        try {
          ctrl = mountPump3DScene({
            container,
            labelsContainer,
            initialPartId: selectedPartId ?? FAULT_PART,
            initialExploded,
            initialXray: true,
            initialLabels: true,
            onSelectPart: (id) => onSelectRef.current?.(id),
            onConditionUpdate: (snap) => onConditionRef.current?.(snap),
            onReady: () => {
              if (active) setReady(true);
            },
          });
          controllerRef.current = ctrl;
        } catch (err) {
          if (active) {
            setWebglError(
              err instanceof Error ? err.message : "No se pudo inicializar el contexto WebGL 3D.",
            );
          }
        }
      })
      .catch((err) => {
        if (active) {
          setWebglError(err instanceof Error ? err.message : "Error cargando el módulo Three.js.");
        }
      });

    return () => {
      active = false;
      ctrl?.dispose();
      controllerRef.current = null;
    };
    // Mount once per viewer instance; subsequent prop changes sync through controllerRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.selectPart(selectedPartId, { focus: false });
  }, [selectedPartId]);

  useEffect(() => {
    if (!focusRequest) return;
    controllerRef.current?.selectPart(focusRequest.partId, { focus: true });
  }, [focusRequest]);

  const toggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    controllerRef.current?.setExploded(next);
  };

  const toggleXray = () => {
    const next = !xray;
    setXray(next);
    controllerRef.current?.setXray(next);
  };

  const toggleLabels = () => {
    const next = !showLabels;
    setShowLabels(next);
    controllerRef.current?.setShowLabels(next);
  };

  const focusBearing = () => {
    onSelectRef.current?.(FAULT_PART);
    controllerRef.current?.selectPart(FAULT_PART, { focus: true });
  };

  const viewGeneral = () => {
    controllerRef.current?.flyToView(exploded ? "explosion" : "general");
  };

  const selectedInfo = selectedPartId ? PUMP_PART_INFO[selectedPartId] : null;
  const isBasePump = !machineRef || machineRef === "BS-2950";

  return (
    <div
      style={{ height: expanded ? "78vh" : height }}
      className={cn(
        "relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0d1522] text-slate-100 shadow-sm",
        className,
      )}
    >
      <div
        ref={canvasHostRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Vista 3D interactiva de la Bomba BS-2950"
      />
      <div
        ref={labelsHostRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        aria-hidden="true"
      />

      {/* Top overlay badges */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/50 bg-red-950/85 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-red-100 backdrop-blur">
            <span className="size-2 animate-pulse rounded-full bg-red-500" />
            FALLA SIMULADA · RODAMIENTO
          </span>
          {!isBasePump && (
            <span className="rounded-full border border-sky-400/40 bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] text-sky-200 backdrop-blur">
              Visor 3D base: Bomba BS-2950 {machineName ? `(${machineName})` : ""}
            </span>
          )}
          {selectedInfo && (
            <span className="rounded-full border border-amber-400/40 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur">
              Pieza: {selectedInfo.title}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? "Restaurar altura" : "Ampliar visor 3D"}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur transition-colors hover:border-sky-400/50 hover:text-white"
        >
          {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          <span className="hidden sm:inline">{expanded ? "Reducir" : "Ampliar"}</span>
        </button>
      </div>

      {/* Bottom floating toolbar */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/85 px-3 py-1.5 text-xs backdrop-blur-md">
        <button
          type="button"
          onClick={viewGeneral}
          className="rounded-full border border-slate-700 bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-slate-100 transition-colors hover:border-sky-400/60 hover:bg-sky-500/20"
        >
          General
        </button>
        <button
          type="button"
          onClick={focusBearing}
          className="rounded-full border border-red-500/60 bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-200 transition-colors hover:bg-red-500/30"
        >
          Rodamiento
        </button>
        <button
          type="button"
          onClick={toggleExplode}
          aria-pressed={exploded}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            exploded
              ? "border-sky-400 bg-sky-400 text-slate-950"
              : "border-slate-700 bg-slate-950/75 text-slate-100 hover:border-sky-400/60",
          )}
        >
          Explotada
        </button>
        <span className="hidden h-4 w-px bg-slate-700 sm:inline-block" aria-hidden="true" />
        <button
          type="button"
          onClick={toggleXray}
          aria-pressed={xray}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            xray
              ? "border-sky-400 bg-sky-400 text-slate-950"
              : "border-slate-700 bg-slate-950/75 text-slate-100 hover:border-sky-400/60",
          )}
        >
          Rayos X
        </button>
        <button
          type="button"
          onClick={toggleLabels}
          aria-pressed={showLabels}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            showLabels
              ? "border-sky-400 bg-sky-400 text-slate-950"
              : "border-slate-700 bg-slate-950/75 text-slate-100 hover:border-sky-400/60",
          )}
        >
          Etiquetas
        </button>
        <span className="hidden px-1 text-[11px] text-slate-400 xl:inline">
          Arrastrar: orbitar · Rueda: zoom · Clic en pieza: enfocar
        </span>
      </div>

      {/* Loading / WebGL error overlay */}
      {!ready && !webglError && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#0d1522]/90">
          <div className="text-center">
            <div className="mx-auto size-7 animate-spin rounded-full border-2 border-sky-400/30 border-t-sky-400" />
            <div className="mt-2.5 text-xs font-medium text-slate-200">
              Cargando modelo 3D Bomba BS-2950…
            </div>
          </div>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#0d1522]/95 p-6 text-center">
          <div className="max-w-sm rounded-lg border border-slate-700 bg-slate-900 p-4 text-xs text-slate-300">
            <div className="font-semibold text-red-300">No se pudo renderizar el visor 3D</div>
            <p className="mt-1 text-slate-400">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
