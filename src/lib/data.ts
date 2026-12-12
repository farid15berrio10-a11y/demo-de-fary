import { actMachines } from "./act-machines";

export type Health = "ok" | "warn" | "crit";

export interface Plant {
  id: string;
  name: string;
  region: string;
}
export interface Component3D {
  id: string;
  name: string;
  health: number;
  part: "motor" | "casing" | "coupling" | "base" | "seal" | "shaft" | "impeller";
}
export interface CascadeNode {
  id: string;
  label: string;
  kind: "source" | "alert" | "target" | "normal";
  health: Health;
  x: number;
  y: number;
}
export interface CascadeEdge {
  from: string;
  to: string;
  critical: boolean;
}
export interface Machine {
  id: string;
  plantId: string;
  ref: string;
  name: string;
  type: string;
  location: string;
  similar: number;
  health: number;
  lastMaintenance: string;
  spareRef: string;
  spareStatus: Health;
  supplier: string;
  warehouse: string;
  etaHours: number;
  lossPerHour: number;
  model: string;
  components: Component3D[];
  monthlyConsumption: number[];
  nodes: CascadeNode[];
  edges: CascadeEdge[];
  telemetry: { label: string; value: string; unit: string; health: Health }[];
}
export interface InventoryItem {
  sku: string;
  name: string;
  supplier: string;
  qty: number;
  min: number;
  expiry: string;
  location: string;
  status: "critico" | "optimo" | "reservado";
  machines: string[];
  category: string;
  unitCost: number;
  repairs: string[];
}
export interface Ticket {
  id: number;
  title: string;
  kind: "issue" | "pr" | "closed";
  labels: string[];
  assignee: string;
  technician: string;
  plantId: string;
  machineId: string;
  opened: string;
  validated: boolean;
  parts: { sku: string; qty: number }[];
  timeline: {
    at: string;
    who: string;
    text: string;
    type: "diag" | "comment" | "part" | "photo" | "status";
  }[];
}
export interface Supplier {
  id: string;
  name: string;
  kind: "Proveedor" | "Taller";
  etaHours: number;
  cost: number;
  rating: number;
  distanceKm: number;
  certified: string;
}

export const healthOf = (v: number): Health => (v >= 75 ? "ok" : v >= 50 ? "warn" : "crit");
export const healthLabel: Record<Health, string> = {
  ok: "Óptima",
  warn: "Desgaste",
  crit: "Crítica",
};

export const plants: Plant[] = [
  { id: "pa", name: "Planta A", region: "Campo Castilla" },
  { id: "pb", name: "Planta B", region: "Campo Rubiales" },
  { id: "ebn", name: "Estación de Bombeo Norte", region: "Oleoducto Caño Limón" },
];

const cascade = (
  a: string,
  b: string,
  c: string,
  crit: boolean,
): Pick<Machine, "nodes" | "edges"> => ({
  nodes: [
    { id: "n1", label: a, kind: "source", health: crit ? "crit" : "ok", x: 80, y: 120 },
    {
      id: "n2",
      label: "MCU / Variador",
      kind: "alert",
      health: crit ? "warn" : "ok",
      x: 300,
      y: 120,
    },
    { id: "n3", label: b, kind: "target", health: crit ? "warn" : "ok", x: 520, y: 70 },
    { id: "n4", label: c, kind: "normal", health: "ok", x: 520, y: 190 },
    { id: "n5", label: "Línea de despacho", kind: "normal", health: "ok", x: 720, y: 120 },
  ],
  edges: [
    { from: "n1", to: "n2", critical: crit },
    { from: "n2", to: "n3", critical: crit },
    { from: "n2", to: "n4", critical: false },
    { from: "n3", to: "n5", critical: crit },
    { from: "n4", to: "n5", critical: false },
  ],
});

const comps = (motor: number, seal: number): Component3D[] => [
  { id: "c-motor", name: "Motor Trifásico Ex-Proof 450HP", health: motor, part: "motor" },
  { id: "c-casing", name: "Carcasa voluta", health: 88, part: "casing" },
  { id: "c-impeller", name: "Impulsor multietapa", health: 71, part: "impeller" },
  { id: "c-seal", name: "Sello mecánico API 682", health: seal, part: "seal" },
  { id: "c-shaft", name: "Eje + rodamientos SKF 6316", health: 64, part: "shaft" },
  { id: "c-coupling", name: "Acople flexible", health: 90, part: "coupling" },
  { id: "c-base", name: "Bancada / skid", health: 95, part: "base" },
];

const tele = (t: number, v: number, p: number): Machine["telemetry"] => [
  {
    label: "Temperatura devanado",
    value: String(t),
    unit: "°C",
    health: t > 120 ? "crit" : t > 95 ? "warn" : "ok",
  },
  {
    label: "Vibración RMS",
    value: v.toFixed(1),
    unit: "mm/s",
    health: v > 7 ? "crit" : v > 4.5 ? "warn" : "ok",
  },
  { label: "Presión descarga", value: String(p), unit: "psi", health: "ok" },
  { label: "Caudal", value: "1 240", unit: "bbl/h", health: "ok" },
  { label: "Corriente", value: "512", unit: "A", health: t > 120 ? "warn" : "ok" },
  { label: "RPM", value: "3 560", unit: "rpm", health: "ok" },
];

export const machines: Machine[] = [
  {
    id: "m1",
    plantId: "pa",
    ref: "BS-2950",
    name: "Bomba BS-2950",
    type: "Bomba",
    location: "Planta A · Tren 2 · Bay 4",
    similar: 0,
    health: 42,
    lastMaintenance: "2026-09-14",
    spareRef: "MTR-EXP-450",
    spareStatus: "crit",
    supplier: "WEG Andina S.A.",
    warehouse: "Pasillo C · Estante 12 · Nivel 3",
    etaHours: 72,
    lossPerHour: 18400,
    model: "LSTM-Vibra v3.2",
    components: comps(42, 58),
    monthlyConsumption: [3, 4, 2, 5, 6, 4, 7, 8, 6, 9, 11, 12],
    ...cascade("Motor 450HP", "Hidrobomba", "Booster P-12", true),
    telemetry: tele(128, 7.8, 1420),
  },
  ...actMachines,
  {
    id: "m6",
    plantId: "pb",
    ref: "ESP-BKR-562",
    name: "Bomba Electrosumergible Baker 562",
    type: "Bomba",
    location: "Planta B · Pozo RB-44",
    similar: 18,
    health: 47,
    lastMaintenance: "2026-06-12",
    spareRef: "CBL-ESP-4",
    spareStatus: "crit",
    supplier: "Baker Hughes",
    warehouse: "Pasillo F · Estante 1 · Nivel 1",
    etaHours: 120,
    lossPerHour: 22800,
    model: "LSTM-Vibra v3.2",
    components: comps(45, 49),
    monthlyConsumption: [4, 5, 6, 5, 7, 8, 9, 8, 10, 11, 12, 14],
    ...cascade("Motor ESP", "Manifold M-3", "Medición", true),
    telemetry: tele(131, 8.2, 2100),
  },
  {
    id: "m7",
    plantId: "pb",
    ref: "TK-API-650",
    name: "Tanque de Almacenamiento TK-650",
    type: "Tanque",
    location: "Planta B · Patio de tanques",
    similar: 8,
    health: 92,
    lastMaintenance: "2026-11-20",
    spareRef: "SEL-FLT-650",
    spareStatus: "ok",
    supplier: "Tecnitanques",
    warehouse: "Pasillo E · Estante 9 · Nivel 1",
    etaHours: 24,
    lossPerHour: 0,
    model: "Prophet-Flow v1.4",
    components: comps(95, 93),
    monthlyConsumption: [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1],
    ...cascade("Techo flotante", "Cargadero", "Drenajes", false),
    telemetry: tele(42, 0.4, 15),
  },
  {
    id: "m8",
    plantId: "ebn",
    ref: "BMP-RUH-HPX",
    name: "Bomba Principal Ruhrpumpen HPX",
    type: "Bomba",
    location: "EBN · Casa de bombas 1",
    similar: 3,
    health: 73,
    lastMaintenance: "2026-10-05",
    spareRef: "RDM-SKF-6316",
    spareStatus: "warn",
    supplier: "SKF Andina",
    warehouse: "Pasillo A · Estante 8 · Nivel 2",
    etaHours: 30,
    lossPerHour: 3100,
    model: "XGB-Health v2.0",
    components: comps(76, 70),
    monthlyConsumption: [2, 2, 3, 2, 3, 3, 4, 3, 4, 4, 5, 5],
    ...cascade("Motor 1200HP", "Oleoducto tramo 4", "Bypass", false),
    telemetry: tele(91, 4.2, 1310),
  },
  {
    id: "m9",
    plantId: "ebn",
    ref: "TRB-SLR-T60",
    name: "Turbina de Gas Solar Taurus 60",
    type: "Turbina",
    location: "EBN · Generación",
    similar: 2,
    health: 85,
    lastMaintenance: "2026-09-29",
    spareRef: "FLT-AIR-T60",
    spareStatus: "ok",
    supplier: "Solar Turbines",
    warehouse: "Pasillo G · Estante 3 · Nivel 1",
    etaHours: 60,
    lossPerHour: 0,
    model: "LSTM-Vibra v3.2",
    components: comps(88, 84),
    monthlyConsumption: [1, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 2],
    ...cascade("Generador", "Subestación", "Respaldo diésel", false),
    telemetry: tele(88, 2.8, 230),
  },
];

export const inventory: InventoryItem[] = [
  {
    sku: "MTR-EXP-450",
    name: "Motor Trifásico Ex-Proof 450HP",
    supplier: "WEG Andina S.A.",
    qty: 0,
    min: 1,
    expiry: "N/A · 20 años",
    location: "C-12-3",
    status: "critico",
    machines: ["m1"],
    category: "Motores",
    unitCost: 86500,
    repairs: ["#402 Rebobinado 2025", "#318 Cambio rodamientos 2024"],
  },
  {
    sku: "SEL-682-C",
    name: "Sello mecánico cartucho API 682",
    supplier: "John Crane",
    qty: 6,
    min: 4,
    expiry: "2028-03",
    location: "A-03-1",
    status: "optimo",
    machines: ["m1"],
    category: "Sellos",
    unitCost: 7400,
    repairs: ["#399 Fuga en m2"],
  },
  {
    sku: "RDM-SKF-6316",
    name: "Rodamiento SKF 6316-2Z/C3",
    supplier: "SKF Andina",
    qty: 3,
    min: 8,
    expiry: "2030-01",
    location: "A-08-2",
    status: "critico",
    machines: ["m1", "m8"],
    category: "Rodamientos",
    unitCost: 640,
    repairs: ["#405 Vibración EBN"],
  },
  {
    sku: "VLV-CTRL-4",
    name: 'Válvula de control Fisher 4" ED',
    supplier: "Emerson Fisher",
    qty: 2,
    min: 2,
    expiry: "N/A",
    location: "B-07-2",
    status: "reservado",
    machines: ["m1"],
    category: "Válvulas",
    unitCost: 15800,
    repairs: [],
  },
  {
    sku: "GSK-T20-NBR",
    name: "Juego empaques NBR placas T20",
    supplier: "Alfa Laval",
    qty: 12,
    min: 4,
    expiry: "2027-06",
    location: "D-02-1",
    status: "optimo",
    machines: ["m1"],
    category: "Empaques",
    unitCost: 2100,
    repairs: ["#377 Limpieza CIP"],
  },
  {
    sku: "VLV-ARL-SC",
    name: "Válvula succión Ariel JGK",
    supplier: "Ariel Corp.",
    qty: 4,
    min: 6,
    expiry: "N/A",
    location: "C-04-2",
    status: "critico",
    machines: ["m1"],
    category: "Válvulas",
    unitCost: 3900,
    repairs: ["#401 Pérdida de eficiencia"],
  },
  {
    sku: "CBL-ESP-4",
    name: "Cable de potencia ESP #4 AWG (m)",
    supplier: "Baker Hughes",
    qty: 120,
    min: 900,
    expiry: "2029-12",
    location: "F-01-1",
    status: "critico",
    machines: ["m6"],
    category: "Eléctricos",
    unitCost: 48,
    repairs: ["#404 Falla aislamiento"],
  },
  {
    sku: "IMP-MSD-7",
    name: "Impulsor etapa 7 Sulzer MSD",
    supplier: "Sulzer Pumps",
    qty: 2,
    min: 1,
    expiry: "N/A",
    location: "C-11-1",
    status: "reservado",
    machines: ["m1"],
    category: "Impulsores",
    unitCost: 12300,
    repairs: [],
  },
  {
    sku: "FLT-AIR-T60",
    name: "Filtro aire admisión Taurus 60",
    supplier: "Solar Turbines",
    qty: 24,
    min: 12,
    expiry: "2027-02",
    location: "G-03-1",
    status: "optimo",
    machines: ["m9"],
    category: "Filtros",
    unitCost: 380,
    repairs: [],
  },
  {
    sku: "SEL-FLT-650",
    name: "Sello periférico techo flotante",
    supplier: "Tecnitanques",
    qty: 2,
    min: 1,
    expiry: "2028-08",
    location: "E-09-1",
    status: "optimo",
    machines: ["m7"],
    category: "Sellos",
    unitCost: 9200,
    repairs: [],
  },
  {
    sku: "ACP-FLX-90",
    name: "Acople flexible Rexnord Thomas 90",
    supplier: "Rexnord",
    qty: 5,
    min: 2,
    expiry: "N/A",
    location: "A-05-3",
    status: "optimo",
    machines: ["m1", "m8"],
    category: "Acoples",
    unitCost: 1850,
    repairs: [],
  },
  {
    sku: "VFD-ABB-ACS880",
    name: "Variador ABB ACS880 500kW",
    supplier: "ABB Colombia",
    qty: 1,
    min: 1,
    expiry: "N/A",
    location: "H-01-1",
    status: "reservado",
    machines: ["m1", "m6"],
    category: "Eléctricos",
    unitCost: 54000,
    repairs: ["#390 Tarjeta de control"],
  },
];

export const tickets: Ticket[] = [
  {
    id: 402,
    title: "Sobretemperatura en devanado del motor 450HP",
    kind: "issue",
    labels: ["Falla Eléctrica", "Urgente", "Planta A"],
    assignee: "Ing. Laura Méndez",
    technician: "WEG Servicios",
    plantId: "pa",
    machineId: "m1",
    opened: "2026-12-09",
    validated: false,
    parts: [],
    timeline: [
      {
        at: "09 dic 08:12",
        who: "Sistema IA",
        text: "Alerta: temperatura 128 °C, salud 42 %. Predicción de falla en 96 h.",
        type: "status",
      },
      {
        at: "09 dic 09:40",
        who: "Laura Méndez",
        text: "Termografía confirma punto caliente en fase B.",
        type: "diag",
      },
      {
        at: "09 dic 10:05",
        who: "Carlos Ruiz",
        text: "Motor de respaldo sin stock. Se solicita cotización.",
        type: "comment",
      },
    ],
  },
  {
    id: 404,
    title: "Falla de aislamiento cable ESP pozo RB-44",
    kind: "issue",
    labels: ["Falla Eléctrica", "Urgente", "Planta B"],
    assignee: "Ing. Andrés Pérez",
    technician: "Baker Hughes",
    plantId: "pb",
    machineId: "m6",
    opened: "2026-12-10",
    validated: false,
    parts: [],
    timeline: [
      {
        at: "10 dic 06:30",
        who: "Sistema IA",
        text: "Caída de resistencia de aislamiento a 12 MΩ.",
        type: "status",
      },
      {
        at: "10 dic 11:00",
        who: "Andrés Pérez",
        text: "Se programa pulling para el viernes.",
        type: "comment",
      },
    ],
  },
  {
    id: 405,
    title: "Vibración creciente en rodamiento lado acople",
    kind: "issue",
    labels: ["Falla Mecánica", "Preventivo", "EBN"],
    assignee: "Ing. Sofía Rojas",
    technician: "SKF Andina",
    plantId: "ebn",
    machineId: "m8",
    opened: "2026-12-11",
    validated: false,
    parts: [],
    timeline: [
      {
        at: "11 dic 14:22",
        who: "Sistema IA",
        text: "Vibración 4.2 mm/s, tendencia +0.3/semana.",
        type: "status",
      },
    ],
  },
  {
    id: 401,
    title: "Reemplazo válvulas de succión cilindro 2",
    kind: "pr",
    labels: ["Falla Mecánica", "Repuesto Asignado", "Planta A"],
    assignee: "Ing. Laura Méndez",
    technician: "Ariel Field Service",
    plantId: "pa",
    machineId: "m1",
    opened: "2026-12-04",
    validated: false,
    parts: [{ sku: "VLV-ARL-SC", qty: 2 }],
    timeline: [
      {
        at: "04 dic 07:50",
        who: "Sistema IA",
        text: "Eficiencia volumétrica cayó a 81 %.",
        type: "status",
      },
      {
        at: "05 dic 10:15",
        who: "Ariel Field Service",
        text: "Diagnóstico: placas de válvula fracturadas.",
        type: "diag",
      },
      {
        at: "05 dic 10:20",
        who: "Ariel Field Service",
        text: "Esquema de despiece adjunto.",
        type: "photo",
      },
      {
        at: "06 dic 08:00",
        who: "Bodega",
        text: "Descontadas 2 × VLV-ARL-SC de C-04-2.",
        type: "part",
      },
    ],
  },
  {
    id: 403,
    title: "Cambio de sello mecánico bomba Sulzer",
    kind: "pr",
    labels: ["Falla Mecánica", "Repuesto Asignado", "Planta A"],
    assignee: "Ing. Carlos Ruiz",
    technician: "John Crane Service",
    plantId: "pa",
    machineId: "m1",
    opened: "2026-12-07",
    validated: false,
    parts: [{ sku: "SEL-682-C", qty: 1 }],
    timeline: [
      {
        at: "07 dic 09:00",
        who: "Carlos Ruiz",
        text: "Goteo visible en sello lado impulsor.",
        type: "diag",
      },
      {
        at: "08 dic 13:30",
        who: "Bodega",
        text: "Descontado 1 × SEL-682-C de A-03-1.",
        type: "part",
      },
    ],
  },
  {
    id: 399,
    title: "Fuga en sello bomba de transferencia",
    kind: "closed",
    labels: ["Falla Mecánica", "Planta A"],
    assignee: "Ing. Carlos Ruiz",
    technician: "John Crane Service",
    plantId: "pa",
    machineId: "m1",
    opened: "2026-11-01",
    validated: true,
    parts: [{ sku: "SEL-682-C", qty: 1 }],
    timeline: [
      { at: "01 nov", who: "Carlos Ruiz", text: "Fuga detectada.", type: "diag" },
      { at: "02 nov", who: "Bodega", text: "Descontado 1 × SEL-682-C.", type: "part" },
      { at: "02 nov", who: "Laura Méndez", text: "Reparación validada y cerrada.", type: "status" },
    ],
  },
  {
    id: 377,
    title: "Limpieza CIP y cambio de empaques T20",
    kind: "closed",
    labels: ["Preventivo", "Planta A"],
    assignee: "Ing. Sofía Rojas",
    technician: "Alfa Laval Service",
    plantId: "pa",
    machineId: "m1",
    opened: "2026-10-28",
    validated: true,
    parts: [{ sku: "GSK-T20-NBR", qty: 1 }],
    timeline: [
      { at: "28 oct", who: "Sofía Rojas", text: "Caída de presión diferencial.", type: "diag" },
      { at: "30 oct", who: "Sofía Rojas", text: "Validado.", type: "status" },
    ],
  },
];

export const suppliers: Supplier[] = [
  {
    id: "s1",
    name: "WEG Andina S.A.",
    kind: "Proveedor",
    etaHours: 72,
    cost: 86500,
    rating: 4.7,
    distanceKm: 180,
    certified: "ATEX / IECEx",
  },
  {
    id: "s2",
    name: "Motores Industriales del Llano",
    kind: "Taller",
    etaHours: 36,
    cost: 21400,
    rating: 4.5,
    distanceKm: 42,
    certified: "Rebobinado EASA",
  },
  {
    id: "s3",
    name: "ABB Service Bogotá",
    kind: "Taller",
    etaHours: 48,
    cost: 28900,
    rating: 4.8,
    distanceKm: 210,
    certified: "ABB Authorized",
  },
  {
    id: "s4",
    name: "Siemens Energy Andina",
    kind: "Proveedor",
    etaHours: 96,
    cost: 91200,
    rating: 4.6,
    distanceKm: 320,
    certified: "ATEX",
  },
  {
    id: "s5",
    name: "John Crane Service",
    kind: "Taller",
    etaHours: 24,
    cost: 7900,
    rating: 4.9,
    distanceKm: 95,
    certified: "API 682",
  },
  {
    id: "s6",
    name: "SKF Andina",
    kind: "Proveedor",
    etaHours: 18,
    cost: 690,
    rating: 4.8,
    distanceKm: 60,
    certified: "SKF Certified",
  },
];

/** Ranks suppliers: lower ETA, cost and distance are better; higher rating is better. */
export function rankSuppliers(list: Supplier[]): Supplier[] {
  const max = (f: (s: Supplier) => number) => Math.max(...list.map(f), 1);
  const mE = max((s) => s.etaHours),
    mC = max((s) => s.cost),
    mD = max((s) => s.distanceKm);
  const score = (s: Supplier) =>
    (1 - s.etaHours / mE) * 0.35 +
    (1 - s.cost / mC) * 0.25 +
    (s.rating / 5) * 0.25 +
    (1 - s.distanceKm / mD) * 0.15;
  return [...list].sort((a, b) => score(b) - score(a)).slice(0, 3);
}

export const financial = {
  monthlyProduction: 48_600_000,
  savedByPrevention: 3_920_000,
  efficiency: 87,
  predictedSpend: 1_240_000,
  predictedProductionPct: 94,
  comparison: [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ].map((m, i) => ({
    mes: m,
    reactiva: 62 + ((i * 7) % 11) + (i % 3) * 4,
    predictiva: Math.max(8, 30 - i * 2 + (i % 2) * 3),
    capitalSalvado: 180 + i * 42,
  })),
  quarterly: [
    { q: "Q1 2027", produccion: 146, gasto: 3.4 },
    { q: "Q2 2027", produccion: 151, gasto: 3.1 },
    { q: "Q3 2027", produccion: 155, gasto: 2.9 },
    { q: "Q4 2027", produccion: 160, gasto: 2.8 },
  ],
};

export const fmtMoney = (n: number) =>
  "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });

/** Semantic-ish search: every word must match some field. */
export function matchesInventory(i: InventoryItem, q: string) {
  const hay = [
    i.sku,
    i.name,
    i.supplier,
    i.category,
    i.location,
    ...i.machines.map((id) => machines.find((m) => m.id === id)?.name ?? ""),
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
