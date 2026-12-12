import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CriticalMachineAlert } from "@/components/app/CriticalMachineAlert";
import { AppStateProvider, useAppState } from "@/lib/store";

const router = vi.hoisted(() => ({ path: "/", navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => router.navigate,
  useRouterState: () => router.path,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), dismiss: vi.fn() } }));

const contexts: FakeAudioContext[] = [];
class FakeAudioContext {
  state = "running";
  sampleRate = 48000;
  onstatechange: (() => void) | null = null;
  samples = new Float32Array(0);
  source = { loop: false, start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn() };
  constructor() {
    contexts.push(this);
  }
  createBuffer(_channels: number, length: number) {
    this.samples = new Float32Array(length);
    return { getChannelData: () => this.samples };
  }
  createBufferSource() {
    return this.source;
  }
  resume = vi.fn(async () => {
    this.state = "running";
    this.onstatechange?.();
  });
  close = vi.fn(async () => {
    this.state = "closed";
  });
}

function PlantSelector() {
  const { setPlantId } = useAppState();
  return <button onClick={() => setPlantId("ebn")}>Cambiar a planta sin alerta</button>;
}

function Shell() {
  return (
    <AppStateProvider>
      <CriticalMachineAlert />
      <PlantSelector />
    </AppStateProvider>
  );
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  contexts.length = 0;
  router.path = "/";
  vi.stubGlobal("AudioContext", FakeAudioContext);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Alerta sonora continua", () => {
  it("repite un único ciclo audible, se silencia de inmediato y se puede reactivar", () => {
    const view = render(<Shell />);
    const first = contexts[0]!;
    expect(first.source.loop).toBe(true);
    expect(first.source.start).toHaveBeenCalledTimes(1);
    const peak = first.samples.reduce((value, v) => Math.max(value, Math.abs(v)), 0);
    expect(peak).toBeCloseTo(0.42, 2);
    expect(first.samples[0]).toBe(0);
    expect(first.samples.at(-1)).toBe(0);
    click("Contraer alerta");
    router.path = "/dashboard";
    view.rerender(<Shell />);
    click("Ver alerta");
    router.path = "/rdop";
    view.rerender(<Shell />);
    expect(contexts).toHaveLength(1);
    expect(first.source.stop).not.toHaveBeenCalled();
    click("Sonido activo");
    expect(first.source.stop).toHaveBeenCalledTimes(1);
    expect(first.source.disconnect).toHaveBeenCalledOnce();
    expect(first.close).toHaveBeenCalledOnce();
    router.path = "/planta";
    view.rerender(<Shell />);
    expect(contexts).toHaveLength(1);
    click("Silenciado");
    expect(contexts).toHaveLength(2);
    expect(contexts[1]!.source.loop).toBe(true);
    view.unmount();
    expect(contexts[1]!.source.stop).toHaveBeenCalledOnce();
  });

  it("espera la interacción del navegador sin duplicar el audio ni reiniciarlo después de silenciar", () => {
    vi.stubGlobal(
      "AudioContext",
      class extends FakeAudioContext {
        override state = "suspended";
      },
    );
    render(<Shell />);
    expect(screen.getByText(/Toca la página/)).toBeVisible();
    const first = contexts[0]!;
    fireEvent.click(document.body);
    fireEvent.keyDown(window, { key: "a" });
    expect(first.resume).toHaveBeenCalledTimes(1);
    expect(first.source.start).toHaveBeenCalledOnce();
    expect(screen.queryByText(/Toca la página/)).toBeNull();
    click("Sonido activo");
    click("Silenciado");
    const second = contexts[1]!;
    click("Sonido activo");
    const calls = second.resume.mock.calls.length;
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.click(document.body);
    expect(second.resume).toHaveBeenCalledTimes(calls);
    expect(second.source.stop).toHaveBeenCalledOnce();
  });

  it("no inicia una alarma en RDOP aislado y la detiene cuando ya no hay condición crítica", () => {
    router.path = "/rdop";
    const view = render(<Shell />);
    expect(contexts).toHaveLength(0);
    router.path = "/dashboard";
    view.rerender(<Shell />);
    expect(screen.getByRole("button", { name: "Sonido activo" })).toBeVisible();
    click("Cambiar a planta sin alerta");
    expect(contexts[0]!.source.stop).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Sonido activo" })).toBeNull();
  });
  it("mantiene la alerta visual si no se admite Web Audio", () => {
    vi.stubGlobal("AudioContext", undefined);
    render(<Shell />);
    expect(screen.getByText("Audio no disponible")).toBeVisible();
    expect(screen.getByRole("alert")).toBeVisible();
  });
});
