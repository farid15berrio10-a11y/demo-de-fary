import { createContext, useContext, useMemo, useState, type ReactNode, type Context } from "react";
import { machines, plants } from "./data";

interface Ctx {
  plantId: string; setPlantId: (id: string) => void;
  machineId: string; setMachineId: (id: string) => void;
  providerOpen: boolean; providerContext: string; openProviders: (context: string) => void; closeProviders: () => void;
}
// Keep one context instance across hot reloads so the provider and hooks always match.
const g = globalThis as unknown as { __petroCtx?: Context<Ctx | null> };
const C = g.__petroCtx ?? (g.__petroCtx = createContext<Ctx | null>(null));

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [plantId, setPlant] = useState(plants[0]?.id ?? "pa");
  const [machineId, setMachineId] = useState("m1");
  const [providerOpen, setOpen] = useState(false);
  const [providerContext, setPC] = useState("");
  const value = useMemo<Ctx>(() => ({
    plantId,
    setPlantId: (id) => { setPlant(id); const first = machines.find((m) => m.plantId === id); if (first) setMachineId(first.id); },
    machineId, setMachineId,
    providerOpen, providerContext,
    openProviders: (c) => { setPC(c); setOpen(true); },
    closeProviders: () => setOpen(false),
  }), [plantId, machineId, providerOpen, providerContext]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useAppState() {
  const v = useContext(C);
  if (!v) throw new Error("useAppState outside provider");
  return v;
}

export function useMachine() {
  const { machineId } = useAppState();
  return machines.find((m) => m.id === machineId) ?? machines[0]!;
}
