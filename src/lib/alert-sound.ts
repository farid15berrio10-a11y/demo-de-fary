export type AlertAudioState = "playing" | "waiting" | "unavailable";

const tones = [
  { start: 0, duration: 0.16, frequency: 880 },
  { start: 0.2, duration: 0.16, frequency: 660 },
  { start: 0.4, duration: 0.16, frequency: 880 },
  { start: 0.6, duration: 0.24, frequency: 660 },
];

// One complete cycle, including a short pause. Fade the edges to avoid clicks.
function alarmBuffer(ctx: AudioContext) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.round(rate * 1.15), rate);
  const samples = buffer.getChannelData(0);
  for (const { start, duration, frequency } of tones) {
    const offset = Math.round(start * rate);
    for (let i = 0; i < duration * rate; i++) {
      const time = i / rate;
      const envelope = Math.min(1, time / 0.015, (duration - time) / 0.035);
      samples[offset + i] = 0.42 * envelope * Math.sin(2 * Math.PI * frequency * time);
    }
  }
  return buffer;
}

// The audio engine loops the buffer even when the browser throttles JavaScript timers.
export function startCriticalAlertSound(onState: (state: AlertAudioState) => void) {
  const Ctx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) {
    onState("unavailable");
    return;
  }

  let context: AudioContext | undefined;
  try {
    const ctx = new Ctx();
    context = ctx;
    const source = ctx.createBufferSource();
    source.buffer = alarmBuffer(ctx);
    source.loop = true;
    source.connect(ctx.destination);
    source.start();

    // A suspended context can leave resume() pending until a trusted user gesture.
    // Queue only one source and never start a second one from an async callback.
    const resume = () => {
      if (ctx.state !== "running" && ctx.state !== "closed") {
        void ctx.resume().catch(() => {});
      }
    };
    const update = () => {
      onState(ctx.state === "running" ? "playing" : "waiting");
    };
    ctx.onstatechange = update;
    update();
    if (navigator.userActivation?.isActive) resume();
    window.addEventListener("click", resume);
    window.addEventListener("keydown", resume);

    return () => {
      window.removeEventListener("click", resume);
      window.removeEventListener("keydown", resume);
      ctx.onstatechange = null;
      source.stop();
      source.disconnect();
      void ctx.close().catch(() => {});
    };
  } catch {
    void context?.close().catch(() => {});
    onState("unavailable");
    return;
  }
}
