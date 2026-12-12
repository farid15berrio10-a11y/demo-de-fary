// Adaptado de farid15berrio10-a11y/model-3d @ a6a2ef3. Licencia MIT en public/model-3d-LICENSE.txt.
import {
  FAULT_PART,
  NOMINAL_PUMP,
  PUMP_PART_INFO,
  PUMP_PARTS_ORDER,
  REPORT_STORAGE_KEY,
  SEED_FAULT_REPORTS,
  type PumpPartId,
  type PumpPartInfo,
  type FaultReport,
} from "./pump3d-data";
import { useMachine } from "./store";

const actParts: Record<PumpPartId, PumpPartInfo> = {
  ...PUMP_PART_INFO,
  succion: {
    ...PUMP_PART_INFO.succion,
    title: "Boca de succión (DN80)",
    desc: "Tubería de entrada axial. El líquido entra al centro del rodete a baja presión y es lanzado hacia afuera por la fuerza centrífuga.",
    specs: [
      ["Diámetro", "DN80"],
      ["Conexión", "Brida PN16"],
      ["Brida (ref. EN 1092-2)", "Ø200 mm · 8 × Ø19"],
      ["Tipo", "Axial (end-suction)"],
      ["Sentido", "Al centro del rodete"],
    ],
  },
  carcasa: {
    ...PUMP_PART_INFO.carcasa,
    title: "Carcasa voluta — Bomba ACT-014",
    desc: "Envuelve al rodete con una cámara en forma de espiral (voluta): a medida que el líquido avanza, el área crece y la velocidad se convierte en presión.",
    specs: [
      ["Material", "Fundición de hierro"],
      ["Tipo", "Voluta simple, patas integrales"],
      ["Presión máx. (ref.)", "16 bar"],
      ["Norma (ref.)", "EN 733 / ISO 2858"],
      ["Punto nominal (sim.)", "Q 125 m³/h · H 45 m"],
    ],
    docs: [
      {
        titulo: "Libro de tipo Etanorm — KSB (datos de operación, bridas EN 1092)",
        tipo: "Fabricante/referencia · PDF",
        url: "https://techworks.ro/wp-content/uploads/2024/01/Etanorm-EU-ME-NA-2.pdf",
      },
      {
        titulo: "Etanorm — KSB (página del producto)",
        tipo: "Fabricante · ksb.com",
        url: "https://www.ksb.com/es-es/lc/productos/bomba/bomba-instalada-en-seco/etanorm-etanorm-myflow-etanorm-pro/e04b",
      },
    ],
  },
  descarga: {
    ...PUMP_PART_INFO.descarga,
    title: "Boca de descarga (DN50)",
    desc: "Salida tangencial superior. Entrega el líquido a alta presión hacia la línea de impulsión del proceso.",
    specs: [
      ["Diámetro", "DN50"],
      ["Conexión", "Brida PN16"],
      ["Brida (ref. EN 1092-2)", "Ø165 mm · 4 × Ø19"],
      ["Orientación", "Vertical ascendente"],
      ["Presión descarga", "Hasta ~7 bar"],
    ],
  },
  rodete: {
    ...PUMP_PART_INFO.rodete,
    title: "Rodete (impulsor)",
    desc: "Única pieza hidráulica activa: sus álabes curvados hacia atrás empujan el líquido radialmente hacia afuera aportando energía cinética y presión.",
    specs: [
      ["Tipo", "Cerrado, 6 álabes"],
      ["Material", "Bronce"],
      ["Diámetro exterior (sim.)", "≈200 mm"],
      ["Diámetro ojo (sim.)", "≈68 mm"],
    ],
  },
  rodamiento: {
    ...PUMP_PART_INFO.rodamiento,
    title: "Rodamiento del eje · Bomba ACT-014",
    desc: "El rodamiento de bolas de la ACT-014 soporta el eje entre la bomba y el acople. El alojamiento tiene visor y copilla de aceite. El pulso rojo señala la falla simulada.",
    fault:
      "FALLA SIMULADA ACTIVA en la bomba ACT-014. Desgaste de la pista interior con pérdida de lubricación. Vibración de referencia de 7,6 mm/s y temperatura de 80 °C.",
  },
  motor: {
    ...PUMP_PART_INFO.motor,
    title: "Motor eléctrico ACT-012",
    desc: "Motor trifásico de inducción con carcasa aleteada que acciona la bomba ACT-014 a través del acople elástico. Su ventilador trasero y las aletas disipan el calor de las pérdidas eléctricas. Los datos de placa son supuestos declarados de esta demo (sin ficha de fabricante del código ACT-012).",
    fault:
      "Sin falla simulada en el motor ACT-012. La alerta del conjunto corresponde al rodamiento de la bomba ACT-014.",
    specs: [
      ["Código / activo", "ACT-012"],
      ["Tipo", "Trifásico TEFC (simulado)"],
      ["Potencia", "18,5 kW · 25 HP (simulado)"],
      ["Velocidad", "≈ 3.500 rpm · 2 polos (simulado)"],
      ["Alimentación", "400 V · 60 Hz (simulado)"],
      ["Protección", "IP55 (simulado)"],
      ["Acciona a", "Bomba ACT-014 vía acople"],
      ["Carcasa (ref. W21)", "160M/L · eje Ø42 mm"],
      ["Rodamientos (ref. W21)", "6309 lado mando / 6209 lado libre"],
    ],
    docs: [
      {
        titulo: "Catálogo WEG W21 (PDF) — frames, dimensiones y rodamientos 160M/L",
        tipo: "Fabricante · weg.net",
        url: "https://static.weg.net/medias/downloadcenter/h68/h5f/WEG-WMO-W21-aluminium-multimounting-50096575-english-web.pdf",
      },
      {
        titulo: "Ficha técnica de motores WEG W21 (referencia comparable)",
        tipo: "Comercial · exhibirequipos.com",
        url: "https://exhibirequipos.com/wp-content/uploads/2022/08/Ficha-tecnica-Motores-WEG-W21.pdf",
      },
      {
        titulo: "Motor WEG W21 25 HP 3600 rpm — publicación comercial",
        tipo: "Comercial · transformotor.com.co",
        url: "https://www.transformotor.com.co/product-page/motor-el%C3%A9ctrico-weg-25-hp-3600-rpm-trif%C3%A1sico",
      },
      {
        titulo: "Manual interno del activo ACT-012",
        tipo: "SIMULADO · documento ficticio, sin archivo en esta demo",
        url: null,
      },
    ],
    commerce: [
      {
        nombre: "Transformotor (Bogotá)",
        ref: "Referencia comparable de mercado — WEG W21 PG025363AQA, 25 HP, 3600 rpm, IE3 (no es el activo ACT-012)",
        precio: "$8.553.582 COP",
        precioNota:
          "Precio publicado en la página del producto (consulta web, 12 dic 2026); precio sujeto a cambios.",
        disponibilidad: "La publicación indica consultar disponibilidad antes de comprar.",
        url: "https://www.transformotor.com.co/product-page/motor-el%C3%A9ctrico-weg-25-hp-3600-rpm-trif%C3%A1sico",
      },
      {
        nombre: "Exhibir Equipos (Bogotá)",
        ref: "Referencia comparable de mercado — WEG W21 PG025363AQA, 25 HP, 3600 rpm, IP55 (no es el activo ACT-012)",
        precio: "$8.910.700 COP",
        precioNota:
          "Precio publicado con IVA incluido en la página del producto (consulta web, 12 dic 2026).",
        disponibilidad:
          "La publicación muestra «In Stock» al momento de la consulta; confirmar antes de comprar.",
        url: "https://exhibirequipos.com/producto/motor-trifasico-25hp-3600rpm-weg-w21-carcasa-aluminio",
      },
    ],
    history: [
      {
        fecha: "2026-11-24",
        evento: "Inspección documental (simulada)",
        detalle:
          "Se verificó en el expediente el registro del activo ACT-012 como accionamiento de la bomba ACT-014.",
      },
      {
        fecha: "2026-08-15",
        evento: "Revisión de terminales (simulada)",
        detalle:
          "Apriete y estado de la caja de terminales registrados documentalmente, sin novedad simulada.",
      },
    ],
  },
  ventilador: {
    ...PUMP_PART_INFO.ventilador,
    title: "Ventilador y cubierta — Motor ACT-012",
    desc: "El ventilador, solidario al eje del motor ACT-012, impulsa aire a través de las aletas del motor. La cubierta con rejilla protege y ordena el flujo de aire.",
    specs: [
      ["Tipo", "Axial, 7 álabes"],
      ["Cubierta", "Acero con rejilla"],
      ["Flujo", "Externo forzado"],
      ["Ruido típico", "72 dB(A)"],
    ],
  },
  base: {
    ...PUMP_PART_INFO.base,
    desc: "Bancada individual del activo, con cuatro apoyos y señalización de seguridad.",
  },
};

export const modelRefs = ["BS-2950", "ACT-014", "ACT-012"] as const;
export type ModelRef = (typeof modelRefs)[number];
export function isModelRef(ref: unknown): ref is ModelRef {
  return modelRefs.some((id) => id === ref);
}
export interface ModelConfig {
  ref: ModelRef;
  primary: PumpPartId;
  parts: PumpPartId[];
  info: Record<PumpPartId, PumpPartInfo>;
  storageKey: string;
  reports: FaultReport[];
  rpm: number;
}
export const models: Record<ModelRef, ModelConfig> = {
  "BS-2950": {
    ref: "BS-2950",
    primary: FAULT_PART,
    parts: PUMP_PARTS_ORDER,
    info: PUMP_PART_INFO,
    storageKey: REPORT_STORAGE_KEY,
    reports: SEED_FAULT_REPORTS,
    rpm: NOMINAL_PUMP.rpm,
  },
  "ACT-014": {
    ref: "ACT-014",
    primary: FAULT_PART,
    parts: [
      "succion",
      "carcasa",
      "descarga",
      "rodete",
      "eje",
      "sello",
      "rodamiento",
      "acople",
      "guardia",
      "base",
    ],
    info: actParts,
    storageKey: "act014-reportes-v1",
    rpm: 3500,
    reports: SEED_FAULT_REPORTS.map((r) => ({
      ...r,
      descripcion: "Bomba ACT-014 · " + r.descripcion,
    })),
  },
  "ACT-012": {
    ref: "ACT-012",
    primary: "motor",
    parts: ["motor", "eje", "acople", "ventilador", "terminal", "base"],
    info: {
      ...actParts,
      eje: {
        ...actParts.eje,
        title: "Eje con chaveta",
        desc: "Transmite el par del motor ACT-012 al medio acople.",
        specs: [
          ["Eje de referencia W21", "Ø42 mm"],
          ["Velocidad simulada", "3500 rpm"],
          ["Unión", "Chaveta"],
        ],
      },
    },
    storageKey: "act012-reportes-v1",
    reports: [],
    rpm: 3500,
  },
};

export function useModel() {
  const { ref } = useMachine();
  if (!isModelRef(ref)) throw new Error("Equipo sin modelo 3D");
  return models[ref];
}
