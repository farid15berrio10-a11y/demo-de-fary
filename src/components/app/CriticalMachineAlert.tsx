import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, BellRing, Siren, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fmtMoney, machines } from "@/lib/data";
import { FAULT_PART } from "@/lib/pump3d-data";
import { isAlertSoundMuted, playCriticalAlertSound, setAlertSoundMuted } from "@/lib/alert-sound";
import { useAppState, useMachine } from "@/lib/store";

export function CriticalMachineAlert() {
  const m = useMachine();
  const { plantId, setMachineId, setSelectedPartId } = useAppState();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const fleetCritical = machines.find((x) => x.plantId === plantId && x.health < 50);
  // The independent RDOP simulation has no link to the plant's equipment.
  const inRdop = pathname === "/rdop";
  const alertMachine = m.health < 50 ? m : (fleetCritical ?? null);

  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => isAlertSoundMuted());
  const lastNotifiedRef = useRef<string | null>(null);

  useEffect(() => {
    if (inRdop) {
      toast.dismiss("critical-machine-alert");
      return;
    }
    if (!alertMachine) return;
    if (lastNotifiedRef.current === alertMachine.id) return;
    lastNotifiedRef.current = alertMachine.id;
    setDismissedId(null);

    const isBS2950 = alertMachine.ref === "BS-2950";
    toast.error(`ALERTA CRÍTICA: ${alertMachine.name} (${alertMachine.health}%)`, {
      id: "critical-machine-alert",
      description: isBS2950
        ? "Falla simulada en rodamiento SKF 6206-2RS1 · Vibración y temperatura elevadas."
        : `${alertMachine.location} · Pérdida estimada ${fmtMoney(alertMachine.lossPerHour)}/h.`,
      duration: 8000,
      action: {
        label: "Ir a Despiece",
        onClick: () => {
          setMachineId(alertMachine.id);
          if (isBS2950) setSelectedPartId(FAULT_PART);
          navigate({ to: "/despiece" });
        },
      },
    });

    let cleanupUnlock: (() => void) | undefined;
    playCriticalAlertSound().then((played) => {
      if (played || typeof window === "undefined") return;
      const unlock = () => {
        void playCriticalAlertSound();
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };
      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });
      cleanupUnlock = () => {
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };
    });

    return () => {
      cleanupUnlock?.();
    };
  }, [inRdop, alertMachine, navigate, setMachineId, setSelectedPartId]);

  if (inRdop || !alertMachine || dismissedId === alertMachine.id) return null;

  const isBS2950 = alertMachine.ref === "BS-2950";
  const alreadyInDespiece = pathname.startsWith("/despiece");

  const handleToggleMute = () => {
    const next = !muted;
    setAlertSoundMuted(next);
    setMuted(next);
    if (!next) {
      void playCriticalAlertSound();
    }
  };

  const handleGoToDespiece = () => {
    setMachineId(alertMachine.id);
    if (isBS2950) setSelectedPartId(FAULT_PART);
    navigate({ to: "/despiece" });
  };

  const banner = (
    <div
      role="alert"
      aria-live="assertive"
      className="border-b-2 border-crit bg-gradient-to-r from-red-600/15 via-red-500/10 to-amber-500/10 px-4 py-3.5 sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-crit/40 bg-crit text-white shadow-sm">
            <Siren className="size-6 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-crit px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                ALERTA CRÍTICA DE MÁQUINA
              </span>
              <span className="font-mono text-xs font-semibold text-crit">
                Salud {alertMachine.health}% · −{fmtMoney(alertMachine.lossPerHour)}/h
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {alertMachine.location}
              </span>
            </div>
            <div className="mt-1 text-base font-bold tracking-tight text-foreground sm:text-lg">
              {alertMachine.name} ({alertMachine.ref}) presenta falla activa
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {isBS2950
                ? "Rodamiento del eje (SKF 6206-2RS1) en condición crítica simulada: vibración ≈ 7,6 mm/s y temperatura ≈ 80 °C."
                : `Componente crítico detectado en ${alertMachine.name}. Requiere inspección inmediata en Despiece y Cascada.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void playCriticalAlertSound()}
            title="Reproducir sonido de alerta"
          >
            <BellRing className="size-3.5 text-crit" /> Sonar alerta
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleToggleMute}
            title={muted ? "Activar sonido de alertas" : "Silenciar sonido de alertas"}
          >
            {muted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
            {muted ? "Silenciado" : "Sonido activo"}
          </Button>
          {!alreadyInDespiece && (
            <Button type="button" size="sm" variant="destructive" onClick={handleGoToDespiece}>
              Ir a Despiece y Cascada <ArrowRight className="size-3.5" />
            </Button>
          )}
          <button
            type="button"
            onClick={() => setDismissedId(alertMachine.id)}
            aria-label="Ocultar alerta"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-crit/10 hover:text-crit"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  if (pathname !== "/dashboard") return banner;
  return (
    <details className="border-b border-crit/25 bg-crit/5">
      <summary className="cursor-pointer px-4 py-2 text-xs sm:px-6">
        <strong className="text-crit">Alerta crítica simulada</strong> · {alertMachine.name} · Salud{" "}
        {alertMachine.health}% <span className="ml-2 underline">Detalles y controles</span>
      </summary>
      {banner}
    </details>
  );
}
