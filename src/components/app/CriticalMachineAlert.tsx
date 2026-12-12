import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Siren, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fmtMoney, machines } from "@/lib/data";
import { isModelRef } from "@/lib/model-catalog";
import { startCriticalAlertSound, type AlertAudioState } from "@/lib/alert-sound";
import { useAppState, useMachine } from "@/lib/store";

export function CriticalMachineAlert() {
  const m = useMachine();
  const { plantId, setMachineId } = useAppState();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const fleetCritical = machines.find(
    (x) => x.plantId === plantId && x.health < 50 && (m.ref !== "ACT-012" || x.ref === "ACT-014"),
  );
  // Consultar inventario por sí solo no activa el sonido de planta.
  const inRdop = pathname === "/rdop";
  const alertMachine = m.health < 50 ? m : (fleetCritical ?? null);

  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [audioState, setAudioState] = useState<AlertAudioState>("waiting");
  const [expanded, setExpanded] = useState(false);
  const [triggered, setTriggered] = useState(false);
  const lastNotifiedRef = useRef<string | null>(null);

  // Keep a previously triggered plant alarm audible during navigation. RDOP alone
  // does not trigger an equipment alert when opened directly.
  const hasAlert = !!alertMachine && (!inRdop || triggered);
  useEffect(() => {
    if (!hasAlert || muted) return;
    return startCriticalAlertSound(setAudioState);
  }, [hasAlert, muted]);

  useEffect(() => {
    if (!alertMachine) {
      lastNotifiedRef.current = null;
      setTriggered(false);
      toast.dismiss("critical-machine-alert");
      return;
    }
    if (inRdop) {
      toast.dismiss("critical-machine-alert");
      return;
    }
    if (lastNotifiedRef.current === alertMachine.id) return;
    lastNotifiedRef.current = alertMachine.id;
    setDismissedId(null);
    setTriggered(true);
    setExpanded(false);

    const bearingFault = alertMachine.ref === "BS-2950" || alertMachine.ref === "ACT-014";
    toast.error(`ALERTA CRÍTICA: ${alertMachine.name} (${alertMachine.health}%)`, {
      id: "critical-machine-alert",
      description: bearingFault
        ? "Falla simulada en rodamiento SKF 6206-2RS1 · Vibración y temperatura elevadas."
        : `${alertMachine.location} · Pérdida estimada ${fmtMoney(alertMachine.lossPerHour)}/h.`,
      duration: 8000,
      action: {
        label: "Ir a Despiece",
        onClick: () => {
          setMachineId(alertMachine.id);
          navigate({
            to: "/despiece",
            search: isModelRef(alertMachine.ref) ? { equipo: alertMachine.ref } : {},
          });
        },
      },
    });
  }, [inRdop, alertMachine, navigate, setMachineId]);

  if (!hasAlert || !alertMachine) return null;

  const bearingFault = alertMachine.ref === "BS-2950" || alertMachine.ref === "ACT-014";
  const alreadyInDespiece = pathname.startsWith("/despiece");
  const inDashboard = pathname === "/dashboard";
  const soundControl =
    audioState === "unavailable" ? (
      <span role="status" className="text-xs">
        Audio no disponible
      </span>
    ) : (
      <div className="flex flex-wrap items-center gap-2">
        {!muted && audioState === "waiting" && (
          <span role="status" className="text-xs">
            Toca la página para iniciar el audio
          </span>
        )}
        <Button
          type="button"
          size="sm"
          variant={muted ? "outline" : "default"}
          onClick={() => setMuted((value) => !value)}
          aria-pressed={!muted}
          title={muted ? "Activar sonido de alertas" : "Silenciar sonido de alertas"}
        >
          {muted ? <VolumeX /> : <Volume2 />}
          {muted ? "Silenciado" : "Sonido activo"}
        </Button>
      </div>
    );

  if (inRdop || dismissedId === alertMachine.id || (inDashboard && !expanded)) {
    return (
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-crit/25 bg-card px-4 py-2 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-crit">Alerta de planta simulada</strong>
          <span>
            {alertMachine.name} · Salud {alertMachine.health}%
          </span>
          {!inRdop && (
            <button
              type="button"
              className="cursor-pointer underline"
              onClick={() => {
                setExpanded(true);
                setDismissedId(null);
              }}
            >
              Ver alerta
            </button>
          )}
        </div>
        {soundControl}
      </div>
    );
  }

  const handleGoToDespiece = () => {
    setMachineId(alertMachine.id);
    navigate({
      to: "/despiece",
      search: isModelRef(alertMachine.ref) ? { equipo: alertMachine.ref } : {},
    });
  };

  return (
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
                Salud {alertMachine.health}%
                {alertMachine.lossPerHour > 0 && <> · −{fmtMoney(alertMachine.lossPerHour)}/h</>}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {alertMachine.location}
              </span>
            </div>
            <div className="mt-1 text-base font-bold tracking-tight text-foreground sm:text-lg">
              {alertMachine.name} presenta falla activa
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {bearingFault
                ? "Rodamiento del eje (SKF 6206-2RS1) en condición crítica simulada: vibración ≈ 7,6 mm/s y temperatura ≈ 80 °C."
                : `Componente crítico detectado en ${alertMachine.name}. Requiere inspección inmediata en Despiece y Cascada.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {soundControl}
          {(!alreadyInDespiece || m.id !== alertMachine.id) && (
            <Button type="button" size="sm" variant="destructive" onClick={handleGoToDespiece}>
              Ir a Despiece y Cascada <ArrowRight className="size-3.5" />
            </Button>
          )}
          <button
            type="button"
            onClick={() => setDismissedId(alertMachine.id)}
            aria-label="Contraer alerta"
            title="Contraer aviso sin cambiar el sonido"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-crit/10 hover:text-crit"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
