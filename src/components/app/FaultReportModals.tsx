import { useModel } from "@/lib/model-catalog";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, Paperclip, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  REPORT_FLOW,
  type FaultEvidence,
  type FaultReport,
  type FaultReportStatus,
  type PumpPartId,
} from "@/lib/pump3d-data";
import { cn } from "@/lib/utils";

const STATUS_BADGE_CLASS: Record<FaultReportStatus, string> = {
  Recibido: "border-sky-500/40 bg-sky-500/10 text-sky-700",
  "En revisión": "border-amber-500/40 bg-amber-500/10 text-amber-700",
  "En atención": "border-orange-500/40 bg-orange-500/10 text-orange-700",
  Cerrado: "border-slate-400/40 bg-slate-500/10 text-slate-600",
};

function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? String(iso)
    : d.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

function fmtSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// Solo se consulta en el cliente. Conserva los cambios al alternar modelos si el
// navegador bloquea el almacenamiento local o si las evidencias agotan la cuota.
const sessionReports = new Map<string, FaultReport[]>();

export function useFaultReports() {
  const { storageKey, reports: seed } = useModel();
  const [reports, setReports] = useState<FaultReport[]>(seed);
  useEffect(() => {
    const cached = sessionReports.get(storageKey);
    if (cached) {
      setReports(cached);
      return;
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : seed;
      setReports(Array.isArray(parsed) ? parsed : seed);
    } catch {
      setReports(seed);
    }
  }, [storageKey, seed]);

  const persist = (next: FaultReport[]) => {
    setReports(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      sessionReports.delete(storageKey);
    } catch {
      sessionReports.set(storageKey, next);
      toast.warning(
        "Almacenamiento local no disponible. Los cambios se conservarán hasta que recargues la página.",
      );
    }
  };

  const addReport = (input: {
    pieza: PumpPartId;
    tipo: string;
    prioridad: string;
    autor: string;
    descripcion: string;
    evidencias: FaultEvidence[];
  }) => {
    const year = new Date().getFullYear();
    let n = reports.length + 1;
    let folio = "";
    do {
      folio = `F-${year}-${String(n).padStart(4, "0")}`;
      n += 1;
    } while (reports.some((r) => r.folio === folio));

    const now = new Date().toISOString();
    const created: FaultReport = {
      folio,
      fecha: now,
      pieza: input.pieza,
      tipo: input.tipo,
      prioridad: input.prioridad,
      autor: input.autor,
      descripcion: input.descripcion,
      estado: "Recibido",
      origen: "Registrado en el navegador",
      evidencias: input.evidencias,
      historial: [{ estado: "Recibido", fecha: now, nota: "Reporte creado" }],
    };
    persist([created, ...reports]);
    return created;
  };

  const advanceReport = (folio: string) => {
    const now = new Date().toISOString();
    let nextState: FaultReportStatus | null = null;
    const next = reports.map((r) => {
      if (r.folio !== folio) return r;
      const idx = REPORT_FLOW.indexOf(r.estado);
      const target = idx >= 0 && idx < REPORT_FLOW.length - 1 ? REPORT_FLOW[idx + 1]! : null;
      if (!target) return r;
      nextState = target;
      return {
        ...r,
        estado: target,
        historial: [
          ...r.historial,
          { estado: target, fecha: now, nota: "Estado actualizado desde el panel de consulta" },
        ],
      };
    });
    persist(next);
    if (nextState) toast.success(`Reporte ${folio} ahora está «${nextState}».`);
  };

  const deleteReport = (folio: string) => {
    persist(reports.filter((r) => r.folio !== folio));
    toast.success(`Reporte ${folio} eliminado.`);
  };

  const openCount = useMemo(() => reports.filter((r) => r.estado !== "Cerrado").length, [reports]);

  return { reports, openCount, addReport, advanceReport, deleteReport };
}

export function CreateFaultReportDialog({
  open,
  onOpenChange,
  defaultPartId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPartId: PumpPartId;
  onCreated: (input: {
    pieza: PumpPartId;
    tipo: string;
    prioridad: string;
    autor: string;
    descripcion: string;
    evidencias: FaultEvidence[];
  }) => FaultReport;
}) {
  const model = useModel();
  const [pieza, setPieza] = useState<PumpPartId>(defaultPartId);
  const [tipo, setTipo] = useState("Vibración anómala");
  const [prioridad, setPrioridad] = useState("Alta");
  const [autor, setAutor] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [evidencias, setEvidencias] = useState<FaultEvidence[]>([]);
  const [evidenceMsg, setEvidenceMsg] = useState("");
  const [readingFiles, setReadingFiles] = useState(false);

  useEffect(() => {
    if (open) {
      setPieza(defaultPartId);
      setEvidencias([]);
      setEvidenceMsg("");
    }
  }, [open, defaultPartId]);

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    if (!files.length) return;
    setReadingFiles(true);
    setEvidenceMsg("Leyendo archivos adjuntos…");
    const added: FaultEvidence[] = [];
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) {
        setEvidenceMsg(`«${f.name}» supera los 5 MB y no se adjuntó.`);
        continue;
      }
      let dataUrl: string | null = null;
      if (f.size <= 1.5 * 1024 * 1024) {
        try {
          dataUrl = await readAsDataURL(f);
        } catch {
          dataUrl = null;
        }
      }
      added.push({ nombre: f.name, tipo: f.type || "archivo", tamano: f.size, dataUrl });
    }
    e.target.value = "";
    const combined = [...evidencias, ...added];
    setEvidencias(combined);
    setReadingFiles(false);
    setEvidenceMsg(
      combined.some((ev) => !ev.dataUrl)
        ? "Nota: los archivos grandes se registran solo con sus metadatos (nombre/tamaño); las imágenes y PDF de hasta 1,5 MB se conservan para abrirlos desde el reporte."
        : "",
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (readingFiles) return;
    const trimmedDesc = descripcion.trim();
    if (trimmedDesc.length < 10) {
      setEvidenceMsg("Describe la falla con al menos 10 caracteres.");
      return;
    }
    const created = onCreated({
      pieza,
      tipo,
      prioridad,
      autor: autor.trim(),
      descripcion: trimmedDesc,
      evidencias,
    });
    setAutor("");
    setDescripcion("");
    setEvidencias([]);
    onOpenChange(false);
    toast.success(`Reporte ${created.folio} creado en estado «Recibido».`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Reportar falla · {model.ref}</DialogTitle>
          <DialogDescription>
            El reporte y las evidencias se guardan en este navegador (almacenamiento local). Las
            imágenes/PDF de hasta 1,5 MB se conservan como vista previa; los demás archivos quedan
            con sus metadatos.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Pieza / componente *
            </label>
            <Select value={pieza} onValueChange={(v) => setPieza(v as PumpPartId)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {model.parts.map((id) => (
                  <SelectItem key={id} value={id}>
                    {model.info[id].title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Tipo de falla *
              </label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    "Vibración anómala",
                    "Ruido anómalo",
                    "Temperatura elevada",
                    "Fuga",
                    "Desgaste / daño visible",
                    "Falla eléctrica",
                    "Otra",
                  ].map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Prioridad *</label>
              <Select value={prioridad} onValueChange={setPrioridad}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Baja", "Media", "Alta", "Crítica"].map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Reportado por (rol o nombre) *
            </label>
            <Input
              required
              value={autor}
              onChange={(e) => setAutor(e.target.value)}
              placeholder="Ej.: Técnico de mantenimiento"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Descripción de la falla *
            </label>
            <Textarea
              required
              minLength={10}
              rows={4}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Describe síntomas observados, cuándo ocurren y antecedentes relevantes (mín. 10 caracteres)."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Adjuntar evidencias (imágenes, PDF, máx. 5 MB por archivo)
            </label>
            <Input
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.log,.csv"
              onChange={handleFiles}
            />
            {evidencias.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {evidencias.map((ev, i) => (
                  <span
                    key={`${ev.nombre}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-md border bg-muted px-2 py-1 text-xs"
                  >
                    {ev.dataUrl && ev.tipo.startsWith("image/") ? (
                      <img src={ev.dataUrl} alt="" className="size-6 rounded object-cover" />
                    ) : (
                      <Paperclip className="size-3.5 text-muted-foreground" />
                    )}
                    <span className="max-w-44 truncate">{ev.nombre}</span>
                    <span className="text-muted-foreground">({fmtSize(ev.tamano)})</span>
                    <button
                      type="button"
                      onClick={() => setEvidencias((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Quitar evidencia"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {evidenceMsg && <p className="mt-1.5 text-xs text-crit">{evidenceMsg}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="destructive" disabled={readingFiles}>
              Guardar reporte
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FaultReportsListDialog({
  open,
  onOpenChange,
  reports,
  initialFolio,
  onAdvance,
  onDelete,
  onFocusPart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reports: FaultReport[];
  initialFolio?: string | null;
  onAdvance: (folio: string) => void;
  onDelete: (folio: string) => void;
  onFocusPart: (partId: PumpPartId) => void;
}) {
  const model = useModel();
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState("Todos");
  const [selectedFolio, setSelectedFolio] = useState<string | null>(initialFolio ?? null);

  useEffect(() => {
    if (open) {
      setSelectedFolio(initialFolio ?? reports[0]?.folio ?? null);
    }
  }, [open, initialFolio, reports]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (estado !== "Todos" && r.estado !== estado) return false;
      if (!q) return true;
      const partTitle = model.info[r.pieza]?.title ?? r.pieza;
      return `${r.folio} ${partTitle} ${r.descripcion} ${r.tipo}`.toLowerCase().includes(q);
    });
  }, [reports, query, estado, model]);

  const selected = filtered.find((r) => r.folio === selectedFolio) ?? filtered[0] ?? null;
  const nextStatus = useMemo(() => {
    if (!selected) return null;
    const idx = REPORT_FLOW.indexOf(selected.estado);
    return idx >= 0 && idx < REPORT_FLOW.length - 1 ? REPORT_FLOW[idx + 1]! : null;
  }, [selected]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Consultar reportes de falla · {model.ref}</DialogTitle>
          <DialogDescription>
            Gestión administrativa local: avanza el estado del reporte o enfoca la pieza en el
            modelo 3D. Los reportes marcados «Simulado (demo)» son ejemplos ficticios.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por folio, pieza o descripción…"
              className="pl-9"
            />
          </div>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Todos", ...REPORT_FLOW].map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-4 md:grid-cols-[260px_1fr]">
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {filtered.map((r) => (
              <button
                key={r.folio}
                type="button"
                onClick={() => setSelectedFolio(r.folio)}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/60",
                  selected?.folio === r.folio && "border-primary bg-accent/60",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">{r.folio}</span>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                      STATUS_BADGE_CLASS[r.estado],
                    )}
                  >
                    {r.estado}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs font-medium">
                  {model.info[r.pieza]?.title ?? r.pieza}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">
                  {r.tipo} · Prioridad {r.prioridad}
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                No hay reportes con ese criterio.
              </p>
            )}
          </div>

          <div className="min-w-0 rounded-lg border bg-card p-4">
            {selected ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold">
                    {selected.folio} — {model.info[selected.pieza]?.title ?? selected.pieza}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        STATUS_BADGE_CLASS[selected.estado],
                      )}
                    >
                      {selected.estado}
                    </span>
                    <span className="rounded-full border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {selected.origen}
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-2 rounded-md border bg-muted/40 p-2.5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">Tipo de falla</dt>
                    <dd className="font-medium">{selected.tipo}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Prioridad</dt>
                    <dd className="font-medium">{selected.prioridad}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Reportado por</dt>
                    <dd className="font-medium">{selected.autor}</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <dt className="text-muted-foreground">Fecha</dt>
                    <dd className="font-mono text-[11px]">{fmtDate(selected.fecha)}</dd>
                  </div>
                </dl>

                <p className="text-sm text-foreground">{selected.descripcion}</p>

                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Historial del reporte
                  </div>
                  <ul className="space-y-1.5 border-l-2 border-primary/30 pl-3 text-xs">
                    {selected.historial.map((h, idx) => (
                      <li key={idx}>
                        <span className="font-mono text-[11px] text-primary">
                          {fmtDate(h.fecha)}
                        </span>{" "}
                        · <strong>{h.estado}</strong> — {h.nota}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Evidencias ({selected.evidencias.length})
                  </div>
                  {selected.evidencias.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selected.evidencias.map((ev, i) => (
                        <span
                          key={`${ev.nombre}-${i}`}
                          className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-2 py-1 text-xs"
                        >
                          {ev.dataUrl && ev.tipo.startsWith("image/") ? (
                            <a
                              href={ev.dataUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5"
                            >
                              <img
                                src={ev.dataUrl}
                                alt=""
                                className="size-7 rounded object-cover"
                              />
                              <span>{ev.nombre}</span>
                            </a>
                          ) : ev.dataUrl ? (
                            <a
                              href={ev.dataUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-primary hover:underline"
                            >
                              <FileText className="size-3.5" />
                              {ev.nombre}
                            </a>
                          ) : (
                            <span className="text-muted-foreground">
                              {ev.nombre} ({fmtSize(ev.tamano)} · metadato)
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">Sin evidencias adjuntas.</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false);
                      onFocusPart(selected.pieza);
                    }}
                  >
                    Enfocar pieza
                  </Button>
                  {nextStatus && (
                    <Button type="button" size="sm" onClick={() => onAdvance(selected.folio)}>
                      Marcar: {nextStatus}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(selected.folio)}
                  >
                    <Trash2 className="size-3.5" /> Eliminar
                  </Button>
                </div>
              </div>
            ) : (
              <p className="py-12 text-center text-xs text-muted-foreground">
                Selecciona un reporte de la lista para ver su detalle.
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
