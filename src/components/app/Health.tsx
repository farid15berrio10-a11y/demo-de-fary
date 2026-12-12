import { cn } from "@/lib/utils";
import { healthLabel, healthOf, type Health } from "@/lib/data";

export const healthText: Record<Health, string> = { ok: "text-ok", warn: "text-warn", crit: "text-crit" };
export const healthBg: Record<Health, string> = { ok: "bg-ok/10 text-ok border-ok/30", warn: "bg-warn/10 text-warn border-warn/30", crit: "bg-crit/10 text-crit border-crit/30" };

export function HealthBadge({ value, health, label }: { value?: number; health?: Health; label?: string }) {
  const h = health ?? healthOf(value ?? 100);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium", healthBg[h])}>
      <span className={cn("size-1.5 rounded-full", h === "ok" ? "bg-ok" : h === "warn" ? "bg-warn" : "bg-crit")} />
      {label ?? healthLabel[h]}
      {value !== undefined && (label === "" ? `${value}%` : ` · ${value}%`)}
    </span>
  );
}

export function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{children}</h3>
      {hint && <span className="font-mono text-[11px] text-muted-foreground">{hint}</span>}
    </div>
  );
}
