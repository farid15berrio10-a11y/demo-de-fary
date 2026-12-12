export type PumpPartId =
  | "succion"
  | "carcasa"
  | "descarga"
  | "rodete"
  | "eje"
  | "sello"
  | "rodamiento"
  | "acople"
  | "guardia"
  | "motor"
  | "ventilador"
  | "terminal"
  | "base";

export interface PumpPartDoc {
  titulo: string;
  tipo: string;
  url: string | null;
}

export interface PumpPartCommerce {
  nombre: string;
  ref: string;
  precio: string;
  precioNota: string;
  disponibilidad: string;
  url: string;
}

export interface PumpPartHistoryItem {
  fecha: string;
  evento: string;
  detalle: string;
}

export interface PumpPartInfo {
  id: PumpPartId;
  title: string;
  desc: string;
  health: number;
  fault?: string;
  specs: [string, string][];
  docs?: PumpPartDoc[];
  commerce?: PumpPartCommerce[];
  history?: PumpPartHistoryItem[];
}

export const FAULT_PART: PumpPartId = "rodamiento";

export const NOMINAL_PUMP = {
  rpm: 2950,
  flow: 125,
  head: 45,
  power: 18.5,
} as const;

export const PUMP_PARTS_ORDER: PumpPartId[] = [
  "succion",
  "carcasa",
  "descarga",
  "rodete",
  "eje",
  "sello",
  "rodamiento",
  "acople",
  "guardia",
  "motor",
  "ventilador",
  "terminal",
  "base",
];

export const PUMP_PART_INFO: Record<PumpPartId, PumpPartInfo> = {
  succion: {
    id: "succion",
    title: "Boca de succión (DN80)",
    desc: "Tubería de entrada axial. El líquido entra al centro del rodete a baja presión y es lanzado hacia afuera por la fuerza centrífuga.",
    health: 92,
    specs: [
      ["Diámetro", "DN80"],
      ["Conexión", "Brida PN16"],
      ["Tipo", "Axial (end-suction)"],
      ["Sentido", "Al centro del rodete"],
    ],
  },
  carcasa: {
    id: "carcasa",
    title: "Carcasa voluta",
    desc: "Envuelve al rodete con una cámara en forma de espiral (voluta): a medida que el líquido avanza, el área crece y la velocidad se convierte en presión.",
    health: 88,
    specs: [
      ["Material", "Fundición de hierro"],
      ["Tipo", "Voluta simple"],
      ["Presión máx.", "10 bar"],
      ["Patas", "Integrales a bancada"],
    ],
  },
  descarga: {
    id: "descarga",
    title: "Boca de descarga (DN50)",
    desc: "Salida tangencial superior. Entrega el líquido a alta presión hacia la línea de impulsión del proceso.",
    health: 90,
    specs: [
      ["Diámetro", "DN50"],
      ["Conexión", "Brida PN16"],
      ["Orientación", "Vertical ascendente"],
      ["Presión descarga", "Hasta ~7 bar"],
    ],
  },
  rodete: {
    id: "rodete",
    title: "Rodete (impulsor)",
    desc: "Única pieza hidráulica activa: sus álabes curvados hacia atrás empujan el líquido radialmente hacia afuera aportando energía cinética y presión.",
    health: 78,
    specs: [
      ["Tipo", "Cerrado, 6 álabes"],
      ["Material", "Bronce"],
      ["Diámetro exterior", "≈165 mm"],
      ["Diámetro ojo", "≈68 mm"],
    ],
  },
  eje: {
    id: "eje",
    title: "Eje del rotor",
    desc: "Transmite el par del motor al rodete a través del sello, el rodamiento y el acople. Gira solidario con el conjunto rotativo.",
    health: 81,
    specs: [
      ["Material", "Acero inoxidable"],
      ["Diámetros", "Ø25–30 mm"],
      ["Apoyo", "Rodamiento rígido"],
      ["Velocidad", "1450–3600 rpm"],
    ],
  },
  sello: {
    id: "sello",
    title: "Sello mecánico",
    desc: "Evita fugas del líquido a lo largo del eje donde este atraviesa la carcasa. Dos caras de fricción (una rotativa y una fija) sellan el paso.",
    health: 74,
    specs: [
      ["Tipo", "Simple, cartucho"],
      ["Caras", "Carbón / cerámica"],
      ["Flush", "Línea de lavado"],
      ["Fuga típica", "≈ gotas/min"],
    ],
  },
  rodamiento: {
    id: "rodamiento",
    title: "Rodamiento del eje",
    desc: "Rodamiento rígido de bolas de una hilera que soporta el eje entre la bomba y el acople, absorbiendo cargas radiales y axiales; el alojamiento tiene visor y copilla de aceite. En esta demo tiene asignada la falla simulada activa (resaltado rojo intermitente).",
    health: 34,
    fault:
      "FALLA SIMULADA ACTIVA — desgaste de la pista interior con pérdida de lubricación (escenario ficticio de capacitación). Síntomas simulados: vibración ≈ 7,6 mm/s y temperatura del alojamiento ≈ 80 °C. No es un diagnóstico de un equipo real; la intervención corresponde a personal autorizado.",
    specs: [
      ["Referencia", "SKF 6206-2RS1 (6206-2RS)"],
      ["Medidas d × D × B", "30 × 62 × 16 mm"],
      ["Carga dinámica C", "20,3 kN"],
      ["Carga estática C0", "11,2 kN"],
      ["Velocidad límite", "8.000 rpm (sellado)"],
      ["Juego radial", "CN"],
      ["Sellos", "Contacto, ambos lados (2RS1)"],
      ["Jaula / peso neto", "Chapa metálica · 0,20 kg"],
    ],
    docs: [
      {
        titulo: "Ficha técnica oficial SKF 6206-2RS1",
        tipo: "Fabricante · skf.com",
        url: "https://www.skf.com/group/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-6206-2RS1",
      },
      {
        titulo: "Catálogo de rodamientos SKF (PDF)",
        tipo: "Fabricante · skfmediahub",
        url: "https://cdn.skfmediahub.skf.com/api/public/09468794f5d8f85a/pdf_preview_medium/09468794f5d8f85a_pdf_preview_medium.pdf",
      },
      {
        titulo: "Distribuidores autorizados SKF en Colombia",
        tipo: "Fabricante · skf.com/co",
        url: "https://www.skf.com/co/organisation/skf-en-colombia/distribuidores-autorizados-skf-en-colombia",
      },
      {
        titulo: "Manual interno de mantenimiento del alojamiento",
        tipo: "SIMULADO · documento ficticio, sin archivo en esta demo",
        url: null,
      },
    ],
    commerce: [
      {
        nombre: "ABC Rodamientos (Bogotá)",
        ref: "Rodamiento 6206 — marca no especificada en la publicación · Puente Aranda, Bogotá",
        precio: "$42.200 COP",
        precioNota: "Precio publicado en la página del producto (consulta web).",
        disponibilidad:
          "Publicación vigente con compra en línea; confirmar stock y marca al cotizar.",
        url: "https://abcrodamientos.co/product-page/rodamiento-6206",
      },
      {
        nombre: "Universal de Partes (Bogotá)",
        ref: "SKF 6206-2RS1/GJN · 30×62×16 mm, sellos de caucho en ambos lados, grasa GJN",
        precio: "No publicado",
        precioNota: "La publicación muestra precio $0: cotizar antes de comprar.",
        disponibilidad: "Consultar disponibilidad por los canales de la página (Bogotá).",
        url: "https://www.universaldepartes.co/product-page/skf-311",
      },
      {
        nombre: "Industrial de Rodillos Ltda. (Bogotá / Barranquilla)",
        ref: "SKF 6206-2RS1 — solicitud de cotización",
        precio: "No publicado",
        precioNota:
          "Cotización en línea; la empresa indica SKF como marca principal y despachos a nivel nacional.",
        disponibilidad: "Confirmar stock y tiempos de entrega al cotizar.",
        url: "https://www.industrialderodillos.com/",
      },
    ],
    history: [
      {
        fecha: "2026-12-10",
        evento: "Reporte F-2026-0001 creado (simulado)",
        detalle:
          "«Vibración anómala» en el alojamiento del rodamiento; estado actual: En revisión.",
      },
      {
        fecha: "2026-11-18",
        evento: "Inspección documental (simulada)",
        detalle:
          "Se registró nivel de aceite en el visor y novedades de vibración en el expediente del equipo.",
      },
      {
        fecha: "2026-09-02",
        evento: "Revisión de condición (simulada)",
        detalle: "Tendencia al alza de vibración anotada para seguimiento administrativo.",
      },
      {
        fecha: "2025-12-05",
        evento: "Reemplazo preventivo anterior (simulado)",
        detalle:
          "Cierre documental del cambio de rodamiento y registro de la referencia instalada.",
      },
    ],
  },
  acople: {
    id: "acople",
    title: "Acople elástico",
    desc: "Une el eje de la bomba con el del motor y compensa pequeñas desalineaciones mediante su estrella elastomérica naranja.",
    health: 90,
    specs: [
      ["Tipo", "De mordazas + estrella"],
      ["Elemento", "Poliuretano 92 Shore"],
      ["Par nominal", "60 Nm"],
      ["Alineación", "Laser < 0,05 mm"],
    ],
  },
  guardia: {
    id: "guardia",
    title: "Protección del acople",
    desc: "Cubierta de seguridad (amarilla) que impide el contacto con el conjunto rotativo. Debe estar siempre instalada con la bomba en marcha.",
    health: 96,
    specs: [
      ["Material", "Acero / policarbonato"],
      ["Norma", "ISO 14120"],
      ["Color", "Amarillo seguridad"],
      ["Retirada", "Solo con equipo parado"],
    ],
  },
  motor: {
    id: "motor",
    title: "Motor eléctrico",
    desc: "Motor trifásico de inducción con carcasa aleteada. Su ventilador trasero y las aletas disipan el calor de las pérdidas eléctricas.",
    health: 86,
    specs: [
      ["Potencia", "18,5 kW"],
      ["Velocidad", "2950 rpm (2 polos)"],
      ["Alimentación", "400 V · 50 Hz"],
      ["Protección", "IP55"],
    ],
  },
  ventilador: {
    id: "ventilador",
    title: "Ventilador y cubierta",
    desc: "El ventilador, solidario al eje, impulsa aire a través de las aletas del motor. La cubierta con rejilla protege y ordena el flujo de aire.",
    health: 94,
    specs: [
      ["Tipo", "Axial, 7 álabes"],
      ["Cubierta", "Acero con rejilla"],
      ["Flujo", "Externo forzado"],
      ["Ruido típico", "72 dB(A)"],
    ],
  },
  terminal: {
    id: "terminal",
    title: "Caja de terminales",
    desc: "Aloja las conexiones eléctricas del bobinado. El cable de alimentación entra por el prensaestopa inferior sellado a la carcasa.",
    health: 93,
    specs: [
      ["Ubicación", "Superior del motor"],
      ["Entrada", "Prensaestopa M25"],
      ["Conexión", "Estrella / triángulo"],
      ["Protección", "IP55"],
    ],
  },
  base: {
    id: "base",
    title: "Bancada / bastidor",
    desc: "Placa base común que mantiene la alineación bomba–motor y absorbe vibraciones. Nivelable con apoyos y pernos de anclaje.",
    health: 95,
    specs: [
      ["Material", "Perfil acero soldado"],
      ["Apoyos", "4 niveladores"],
      ["Señalización", "Frangeado de seguridad"],
      ["Anclaje", "Pernos M16"],
    ],
  },
};

export type FaultReportStatus = "Recibido" | "En revisión" | "En atención" | "Cerrado";

export interface FaultEvidence {
  nombre: string;
  tipo: string;
  tamano: number;
  dataUrl: string | null;
}

export interface FaultReportHistoryEntry {
  estado: FaultReportStatus;
  fecha: string;
  nota: string;
}

export interface FaultReport {
  folio: string;
  fecha: string;
  pieza: PumpPartId;
  tipo: string;
  prioridad: string;
  autor: string;
  descripcion: string;
  estado: FaultReportStatus;
  origen: string;
  evidencias: FaultEvidence[];
  historial: FaultReportHistoryEntry[];
}

export const REPORT_STORAGE_KEY = "bs2950-reportes-v1";
export const REPORT_FLOW: FaultReportStatus[] = [
  "Recibido",
  "En revisión",
  "En atención",
  "Cerrado",
];

export const SEED_FAULT_REPORTS: FaultReport[] = [
  {
    folio: "F-2026-0001",
    fecha: "2026-12-10T08:30:00",
    pieza: "rodamiento",
    tipo: "Vibración anómala",
    prioridad: "Alta",
    autor: "Rol técnico (simulado)",
    descripcion:
      "Escenario simulado de capacitación: vibración y temperatura elevadas en el alojamiento del rodamiento, resaltado en rojo intermitente en el modelo 3D.",
    estado: "En revisión",
    origen: "Simulado (demo)",
    evidencias: [
      {
        nombre: "informe-vibracion-sim.pdf",
        tipo: "application/pdf",
        tamano: 482000,
        dataUrl: null,
      },
    ],
    historial: [
      { estado: "Recibido", fecha: "2026-12-10T08:30:00", nota: "Reporte creado (simulado)" },
      {
        estado: "En revisión",
        fecha: "2026-12-10T10:15:00",
        nota: "Asignado para revisión administrativa (simulado)",
      },
    ],
  },
  {
    folio: "F-2026-0002",
    fecha: "2026-10-03T14:20:00",
    pieza: "sello",
    tipo: "Fuga",
    prioridad: "Media",
    autor: "Rol técnico (simulado)",
    descripcion:
      "Ejemplo simulado y ya cerrado: goteo intermitente en el sello mecánico registrado y cerrado documentalmente.",
    estado: "Cerrado",
    origen: "Simulado (demo)",
    evidencias: [],
    historial: [
      { estado: "Recibido", fecha: "2026-10-03T14:20:00", nota: "Reporte creado (simulado)" },
      { estado: "En revisión", fecha: "2026-10-03T16:40:00", nota: "Revisado (simulado)" },
      {
        estado: "En atención",
        fecha: "2026-10-04T09:10:00",
        nota: "En gestión administrativa (simulado)",
      },
      { estado: "Cerrado", fecha: "2026-10-05T11:00:00", nota: "Cierre documental (simulado)" },
    ],
  },
];
