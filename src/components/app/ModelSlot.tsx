import { Box } from "lucide-react";

/** Espacio reservado para el modelo 3D del usuario (aún no cargado). */
export function ModelSlot({ machine, height = 420 }: { machine: string; height?: number }) {
  return (
    <div style={{ height }} className="grid w-full place-items-center rounded-lg border border-dashed bg-card dot-grid">
      <div className="max-w-xs bg-card p-4 text-center">
        <Box className="mx-auto size-8 text-muted-foreground" strokeWidth={1.25} />
        <div className="mt-3 text-sm font-medium">Modelo 3D pendiente de carga</div>
        <div className="mt-1 font-mono text-[11px] text-muted-foreground">{machine}</div>
      </div>
    </div>
  );
}
