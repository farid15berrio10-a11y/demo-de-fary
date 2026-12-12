import type { Machine } from "./data";

// Catálogo y parámetros del reto de bodegas al 01/12/2026.
// Las relaciones mecánicas y la condición pertenecen al escenario 3D de model-3d.
export const actCatalog = {
  "ACT-014": { sku: "MAT-014", days: 114, supplier: "PV-04" },
  "ACT-012": { sku: "MAT-012", days: 163, supplier: "PV-10" },
} as const;

function actMachine(ref: keyof typeof actCatalog): Machine {
  const motor = ref === "ACT-012";
  const item = actCatalog[ref];
  return {
    id: ref,
    ref,
    plantId: "pa",
    name: motor ? "Motor ACT-012" : "Bomba ACT-014",
    type: motor ? "Motor" : "Bomba",
    location: "Planta A · Conjunto ACT (simulado)",
    health: motor ? 86 : 34,
    similar: 0,
    lastMaintenance: motor ? "2026-11-24" : "2026-11-18",
    spareRef: item.sku,
    spareStatus: "crit",
    supplier: item.supplier,
    warehouse: "Inventarios RDOP",
    etaHours: item.days * 24,
    lossPerHour: 0,
    model: "Simulación ACT · 3500 rpm",
    components: motor
      ? [{ id: "motor", name: "Motor trifásico TEFC", part: "motor", health: 86 }]
      : [{ id: "rodamiento", name: "Rodamiento SKF 6206-2RS1", part: "shaft", health: 34 }],
    monthlyConsumption: [],
    nodes: [
      { id: "motor", label: "Motor ACT-012", kind: "source", health: "ok", x: 90, y: 115 },
      { id: "acople", label: "Acople", kind: "normal", health: "ok", x: 270, y: 115 },
      { id: "rodamiento", label: "Rodamiento", kind: "alert", health: "crit", x: 450, y: 115 },
      { id: "bomba", label: "Bomba ACT-014", kind: "target", health: "crit", x: 660, y: 115 },
    ],
    edges: [
      { from: "motor", to: "acople", critical: false },
      { from: "acople", to: "rodamiento", critical: false },
      { from: "rodamiento", to: "bomba", critical: true },
    ],
    telemetry: [
      { label: "Velocidad nominal simulada", value: "3500", unit: "rpm", health: "ok" },
      {
        label: "Vibración de referencia",
        value: motor ? "1,7" : "7,6",
        unit: "mm/s",
        health: motor ? "ok" : "crit",
      },
      {
        label: motor ? "Temperatura del motor" : "Temperatura del alojamiento",
        value: motor ? "82" : "80",
        unit: "°C",
        health: motor ? "ok" : "crit",
      },
      ...(motor
        ? [
            { label: "Potencia", value: "18,5", unit: "kW", health: "ok" as const },
            { label: "Tensión", value: "400", unit: "V", health: "ok" as const },
            { label: "Frecuencia", value: "60", unit: "Hz", health: "ok" as const },
          ]
        : [
            { label: "Caudal nominal", value: "125", unit: "m³/h", health: "ok" as const },
            { label: "Altura nominal", value: "45", unit: "m", health: "ok" as const },
            { label: "Presión nominal de brida", value: "16", unit: "bar", health: "ok" as const },
          ]),
    ],
  };
}

export const actMachines = [actMachine("ACT-014"), actMachine("ACT-012")];
