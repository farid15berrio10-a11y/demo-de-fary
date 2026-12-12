import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
  type Context,
} from "react";
import { machines } from "./data";
import { FAULT_PART, type PumpPartId } from "./pump3d-data";

interface Ctx {
  plantId: string;
  setPlantId: (id: string) => void;
  machineId: string;
  setMachineId: (id: string) => void;
  selectedPartId: PumpPartId | null;
  setSelectedPartId: (id: PumpPartId | null) => void;
  providerOpen: boolean;
  providerContext: string;
  openProviders: (context: string) => void;
  closeProviders: () => void;
}
// Keep one context instance across hot reloads so the provider and hooks always match.
const g = globalThis as unknown as { __petroCtx?: Context<Ctx | null> };
const C = g.__petroCtx ?? (g.__petroCtx = createContext<Ctx | null>(null));

export function AppStateProvider({
  children,
  initialRef,
}: {
  children: ReactNode;
  initialRef?: string | null;
}) {
  const initial = machines.find((machine) => machine.ref === initialRef) ?? machines[0]!;
  const [plantId, setPlant] = useState(initial.plantId);
  const [machineId, setMachine] = useState(initial.id);
  const [selectedPartId, setSelectedPartId] = useState<PumpPartId | null>(
    initial.ref === "ACT-012" ? "motor" : FAULT_PART,
  );
  const setMachineId = useCallback((id: string) => {
    const machine = machines.find((m) => m.id === id);
    if (!machine) return;
    setPlant(machine.plantId);
    setMachine(machine.id);
    setSelectedPartId(machine.ref === "ACT-012" ? "motor" : FAULT_PART);
  }, []);
  const [providerOpen, setOpen] = useState(false);
  const [providerContext, setPC] = useState("");
  const value = useMemo<Ctx>(
    () => ({
      plantId,
      setPlantId: (id) => {
        setPlant(id);
        const first = machines.find((m) => m.plantId === id);
        if (first) setMachineId(first.id);
      },
      machineId,
      setMachineId,
      selectedPartId,
      setSelectedPartId,
      providerOpen,
      providerContext,
      openProviders: (c) => {
        setPC(c);
        setOpen(true);
      },
      closeProviders: () => setOpen(false),
    }),
    [plantId, machineId, selectedPartId, providerOpen, providerContext, setMachineId],
  );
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
