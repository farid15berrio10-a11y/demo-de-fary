import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { FAULT_PART, type PumpPartId } from "@/lib/pump3d-data";
import type { PumpConditionSnapshot, PumpSceneController } from "@/lib/pump3d-scene";
import { cn } from "@/lib/utils";

export interface Pump3DViewerProps {
  selectedPartId: PumpPartId | null;
  onSelectPart?: (id: PumpPartId | null) => void;
  focusRequest?: { partId: PumpPartId; seq: number } | null;
  initialExploded?: boolean;
  height?: number;
  onConditionChange?: (cond: PumpConditionSnapshot) => void;
  className?: string;
}

export function Pump3DViewer({
  selectedPartId,
  onSelectPart,
  focusRequest,
  initialExploded = false,
  height = 480,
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

  return (
    <div
      style={{ height: expanded ? "76vh" : height }}
      className={cn("relative w-full overflow-hidden rounded-lg border bg-card", className)}
    >
      <div
        ref={canvasHostRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Modelo 3D interactivo de la Bomba BS-2950"
      />
      <div
        ref={labelsHostRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        title={expanded ? "Restaurar altura" : "Ampliar modelo 3D"}
        className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-md border bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur transition-colors hover:bg-muted"
      >
        {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        <span className="hidden sm:inline">{expanded ? "Reducir" : "Ampliar"}</span>
      </button>

      {/* Únicamente botones de control del modelo 3D */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full border bg-background/90 px-3 py-1.5 text-xs shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={viewGeneral}
          className="rounded-full border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted"
        >
          General
        </button>
        <button
          type="button"
          onClick={focusBearing}
          className="rounded-full border border-crit/50 bg-crit/10 px-2.5 py-1 text-[11px] font-semibold text-crit transition-colors hover:bg-crit/20"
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
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-foreground hover:bg-muted",
          )}
        >
          Explotada
        </button>
        <span className="hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
        <button
          type="button"
          onClick={toggleXray}
          aria-pressed={xray}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            xray
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-foreground hover:bg-muted",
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
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-foreground hover:bg-muted",
          )}
        >
          Etiquetas
        </button>
      </div>

      {!ready && !webglError && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-card/80">
          <div className="text-center">
            <div className="mx-auto size-7 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
            <div className="mt-2 text-xs font-medium text-muted-foreground">
              Cargando modelo 3D…
            </div>
          </div>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-card/95 p-6 text-center">
          <div className="max-w-sm rounded-lg border bg-background p-4 text-xs">
            <div className="font-semibold text-crit">No se pudo renderizar el modelo 3D</div>
            <p className="mt-1 text-muted-foreground">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
