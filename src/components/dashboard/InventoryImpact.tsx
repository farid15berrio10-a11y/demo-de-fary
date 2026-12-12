import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  Boxes,
  CircleDollarSign,
  PackageCheck,
  PackageX,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Toggle } from "@/components/rdop/Shared";
import { fmt, money, names, pct, policies } from "@/lib/rdop";
import { cn } from "@/lib/utils";

const alternatives = { P1: names.P1, P2: names.P2 };

export function InventoryImpact() {
  const [id, setId] = useState<keyof typeof alternatives>("P2");
  const base = policies.P0_sim;
  const next = policies[id];
  const change = next.serviceAB - base.serviceAB;
  const indicators = [
    {
      label: "Capital promedio",
      icon: CircleDollarSign,
      delta: money(Math.abs(next.releasedAverage)),
      up: next.releasedAverage < 0,
      adverse: next.releasedAverage < 0,
      before: fmt(base.average),
      after: money(next.average),
    },
    {
      label: "Excedente al cierre",
      icon: Boxes,
      delta: pct(100 * (1 - next.excess / base.excess)),
      up: false,
      before: fmt(base.excess),
      after: money(next.excess),
    },
    {
      label: "Servicio crítico A/B",
      icon: PackageCheck,
      delta: fmt(change, 1) + " pp",
      up: true,
      before: pct(base.serviceAB),
      after: pct(next.serviceAB),
    },
    {
      label: "Faltantes A/B",
      icon: PackageX,
      delta: pct(100 * (1 - next.stockoutsAB / base.stockoutsAB)),
      up: false,
      before: base.stockoutsAB,
      after: next.stockoutsAB + " eventos",
    },
  ];
  return (
    <section className="space-y-4 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Impacto en inventarios</h2>
          <p className="text-sm text-muted-foreground">
            RDOP · Frente a P0 simulada · Dic 2025 – nov 2026
          </p>
        </div>
        <Toggle label="Política de inventario" choices={alternatives} value={id} onChange={setId} />
      </div>
      <div className="@container" aria-live="polite">
        <dl className="grid gap-3 @min-[21rem]:grid-cols-2 @4xl:grid-cols-4">
          {indicators.map(({ label, icon: Icon, delta, up, adverse, before, after }) => {
            const Direction = up ? ArrowUpRight : ArrowDownRight;
            return (
              <div key={label} className="rounded-xl border bg-card p-3 @md:p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium @md:text-sm">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  {label}
                </dt>
                <dd
                  className={cn(
                    "mt-3 flex items-center gap-1 text-xl font-semibold tracking-tight tabular-nums @md:text-2xl",
                    adverse
                      ? "text-amber-800 dark:text-amber-300"
                      : "text-teal-700 dark:text-teal-300",
                  )}
                >
                  <Direction className="size-5 shrink-0" />
                  <span className="sr-only">{up ? "Aumenta" : "Disminuye"}</span>
                  {delta}
                </dd>
                <dd className="mt-1 flex flex-wrap items-center gap-1 text-xs tabular-nums @md:text-sm">
                  <span className="text-muted-foreground">{before}</span>
                  <ArrowRight className="size-3.5 text-muted-foreground" />
                  <span className="sr-only">a</span>
                  {after}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent/60 px-4 py-3 text-sm">
          <div className="min-w-0 flex-1 basis-72">
            <strong>
              {id} libera {money(next.releasedClosing)} al cierre.
            </strong>{" "}
            {id === "P1"
              ? "Requiere más capital promedio y registra el menor número de faltantes."
              : "Reduce el capital promedio y mejora el servicio frente a P0 simulada."}
          </div>
          <Link
            to="/rdop"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Comparar políticas RDOP <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Los montos son millones de COP. El promedio y el cierre no se suman. El cambio en servicio
        se mide en puntos porcentuales (pp). Cada evento representa un material con faltante en un
        mes.
      </p>
    </section>
  );
}
