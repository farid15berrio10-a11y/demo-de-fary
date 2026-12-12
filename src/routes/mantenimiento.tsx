import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, CircleDot, GitMerge, GitPullRequest, Image, MessageSquare, Package, Sparkles, Stethoscope, Activity } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { SectionTitle } from "@/components/app/Health";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { machines, plants, tickets as seed, type Ticket } from "@/lib/data";
import { useAppState } from "@/lib/store";
import { pickTab, tabSearch } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const TABS = ["issues", "prs", "cerrado"] as const;
const kindOf = { issues: "issue", prs: "pr", cerrado: "closed" } as const;
const icons = { diag: Stethoscope, comment: MessageSquare, part: Package, photo: Image, status: Activity };
const labelTone = (l: string) => l === "Urgente" ? "bg-crit/10 text-crit border-crit/30" : l.startsWith("Falla") ? "bg-warn/10 text-warn border-warn/30" : l === "Repuesto Asignado" ? "bg-ok/10 text-ok border-ok/30" : "bg-accent text-accent-foreground border-transparent";

export const Route = createFileRoute("/mantenimiento")({
  validateSearch: tabSearch,
  head: () => ({ meta: [
    { title: "Mantenimiento · PetroTwin" },
    { name: "description", content: "Trazabilidad de incidencias y órdenes de reparación al estilo GitHub." },
    { property: "og:title", content: "Mantenimiento · PetroTwin" },
    { property: "og:description", content: "Trazabilidad de incidencias y órdenes de reparación al estilo GitHub." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Mantenimiento,
});

function Mantenimiento() {
  const tab = pickTab(Route.useSearch().tab, TABS);
  const navigate = Route.useNavigate();
  const { openProviders } = useAppState();
  const [list, setList] = useState<Ticket[]>(seed);
  const filtered = list.filter((t) => t.kind === kindOf[tab]);
  const [openId, setOpenId] = useState<number | undefined>(undefined);
  const t = list.find((x) => x.id === openId) ?? filtered[0];
  const [comment, setComment] = useState("");

  const update = (id: number, f: (t: Ticket) => Ticket) => setList((l) => l.map((x) => (x.id === id ? f(x) : x)));
  const merge = (x: Ticket) => { update(x.id, (o) => ({ ...o, kind: "closed", validated: true, timeline: [...o.timeline, { at: "Ahora", who: "Tú", text: "Reparación validada y fusionada.", type: "status" }] })); toast.success(`#${x.id} validada y cerrada`); };

  return (
    <div>
      <PageHeader title="Histórico de Reparaciones y Mantenimiento" subtitle="Incidencias, órdenes en curso e historial validado" />
      <div className="px-6"><SubTabs value={tab} onChange={(v) => { setOpenId(undefined); navigate({ search: { tab: v } }); }} tabs={[
        { id: "issues", label: "Incidencias Abiertas", count: list.filter((x) => x.kind === "issue").length },
        { id: "prs", label: "Órdenes en Curso", count: list.filter((x) => x.kind === "pr").length },
        { id: "cerrado", label: "Historial Cerrado", count: list.filter((x) => x.kind === "closed").length }]} /></div>
      <div className="grid gap-5 p-6 lg:grid-cols-[2fr_3fr]">
        <ul className="divide-y self-start rounded-lg border bg-card">
          {filtered.map((x) => {
            const Icon = x.kind === "issue" ? CircleDot : x.kind === "pr" ? GitPullRequest : CheckCircle2;
            return (
              <li key={x.id}>
                <button onClick={() => setOpenId(x.id)} className={cn("flex w-full gap-3 p-4 text-left hover:bg-muted/60", t?.id === x.id && "bg-accent/50")}>
                  <Icon className={cn("mt-0.5 size-4 shrink-0", x.kind === "issue" ? "text-ok" : x.kind === "pr" ? "text-primary" : "text-muted-foreground")} />
                  <div className="min-w-0">
                    <div className="font-medium">{x.title}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">{x.labels.map((l) => <span key={l} className={cn("rounded-full border px-2 py-0.5 text-[10px]", labelTone(l))}>{l}</span>)}</div>
                    <div className="mt-1.5 font-mono text-[11px] text-muted-foreground">#{x.id} · {x.opened} · {x.assignee} · {x.technician}</div>
                  </div>
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && <li className="p-8 text-center text-sm text-muted-foreground">Nada en esta pestaña.</li>}
        </ul>
        {t && (
          <div className="min-w-0 rounded-lg border bg-card p-5">
            <div className="font-mono text-xs text-muted-foreground">#{t.id} · {plants.find((p) => p.id === t.plantId)?.name} · {machines.find((m) => m.id === t.machineId)?.name}</div>
            <h2 className="mt-1 text-lg font-semibold">{t.title}</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs"><span className="text-muted-foreground">Responsable: <b className="text-foreground">{t.assignee}</b></span><span className="text-muted-foreground">Técnico externo: <b className="text-foreground">{t.technician}</b></span></div>
            <ol className="mt-5 space-y-4 border-l pl-5">
              {t.timeline.map((e, i) => { const I = icons[e.type]; return (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] grid size-5 place-items-center rounded-full border bg-card"><I className="size-3" /></span>
                  <div className="font-mono text-[11px] text-muted-foreground">{e.at} · {e.who}</div>
                  <div className="text-sm">{e.text}</div>
                  {e.type === "photo" && <div className="mt-2 h-20 w-40 rounded border dot-grid" />}
                </li>); })}
            </ol>
            {t.parts.length > 0 && <div className="mt-5"><SectionTitle>Piezas descontadas del stock</SectionTitle><div className="flex flex-wrap gap-2">{t.parts.map((p) => <span key={p.sku} className="rounded border px-2 py-1 font-mono text-xs">{p.qty} × {p.sku}</span>)}</div></div>}
            {t.kind !== "closed" && (
              <div className="mt-5 space-y-2">
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Agregar comentario técnico…" />
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" disabled={!comment.trim()} onClick={() => { update(t.id, (o) => ({ ...o, timeline: [...o.timeline, { at: "Ahora", who: "Tú", text: comment.trim(), type: "comment" }] })); setComment(""); }}>Comentar</Button>
                  <Button variant="outline" onClick={() => openProviders(`#${t.id} ${t.title}`)}><Sparkles className="size-4" /> Talleres IA</Button>
                  {t.kind === "pr" && <Button className="ml-auto bg-ok text-primary-foreground hover:bg-ok/90" onClick={() => merge(t)}><GitMerge className="size-4" /> Merge / Validar Reparación</Button>}
                  {t.kind === "issue" && <Button className="ml-auto" onClick={() => { update(t.id, (o) => ({ ...o, kind: "pr", labels: [...o.labels, "Repuesto Asignado"] })); toast.success(`#${t.id} convertida en orden de reparación`); }}><GitPullRequest className="size-4" /> Crear orden de reparación</Button>}
                </div>
              </div>
            )}
            {t.validated && <div className="mt-5 flex items-center gap-2 rounded-md border border-ok/30 bg-ok/10 p-3 text-sm text-ok"><CheckCircle2 className="size-4" /> Reparación validada</div>}
          </div>
        )}
      </div>
    </div>
  );
}
