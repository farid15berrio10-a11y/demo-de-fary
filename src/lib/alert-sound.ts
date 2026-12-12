let sharedAudioCtx: AudioContext | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function isAlertSoundMuted() {
  return muted;
}

export function setAlertSoundMuted(next: boolean) {
  muted = next;
}

/**
 * Emite una secuencia corta de alarma industrial mediante Web Audio API.
 * Devuelve true si pudo reproducirse de inmediato; false si el navegador
 * requiere interacción previa del usuario para desbloquear el audio.
 */
export async function playCriticalAlertSound(): Promise<boolean> {
  if (muted) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  if (ctx.state !== "running") return false;

  const now = ctx.currentTime;
  const pattern: { start: number; dur: number; freq: number }[] = [
    { start: 0, dur: 0.14, freq: 880 },
    { start: 0.18, dur: 0.14, freq: 660 },
    { start: 0.38, dur: 0.14, freq: 880 },
    { start: 0.56, dur: 0.22, freq: 660 },
  ];

  for (const step of pattern) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(step.freq, now + step.start);

    gain.gain.setValueAtTime(0.0001, now + step.start);
    gain.gain.exponentialRampToValueAtTime(0.14, now + step.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + step.start + step.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + step.start);
    osc.stop(now + step.start + step.dur + 0.02);
  }

  return true;
}
