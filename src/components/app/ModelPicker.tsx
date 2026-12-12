import { Link } from "@tanstack/react-router";
import { Boxes, Cog, Waves } from "lucide-react";
import { machines } from "@/lib/data";
import { modelRefs } from "@/lib/model-catalog";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ModelPicker({ active = false }: { active?: boolean }) {
  const { machineId } = useAppState();
  return (
    <nav aria-label="Modelos 3D" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Boxes className="size-4" /> Modelos 3D
      </span>
      {modelRefs.map((ref) => {
        const item = machines.find((m) => m.ref === ref)!;
        const selected = active && machineId === item.id;
        const Icon = item.type === "Motor" ? Cog : Waves;
        return (
          <Link
            key={ref}
            to="/despiece"
            search={{ equipo: ref, tab: "despiece" }}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent",
            )}
          >
            <Icon className="size-4" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
