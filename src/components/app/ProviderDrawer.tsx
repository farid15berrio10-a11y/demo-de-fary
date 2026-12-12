import { Clock, MapPin, Star, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { fmtMoney, rankSuppliers, suppliers } from "@/lib/data";
import { useAppState } from "@/lib/store";

export function ProviderDrawer() {
  const { providerOpen, closeProviders, providerContext } = useAppState();
  const top = rankSuppliers(suppliers);
  return (
    <Sheet open={providerOpen} onOpenChange={(o) => !o && closeProviders()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2"><Sparkles className="size-4 text-primary" /> Conexión IA Proveedores & Talleres</SheetTitle>
          <SheetDescription>Contexto: <span className="font-mono">{providerContext}</span>. Ranking por ETA, costo, calificación y cercanía.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6">
          {top.map((s, i) => (
            <div key={s.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-muted-foreground">#{i + 1} · {s.kind} · {s.certified}</div>
                  <div className="font-medium">{s.name}</div>
                </div>
                <span className="flex items-center gap-1 font-mono text-xs"><Star className="size-3 fill-warn text-warn" />{s.rating}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
                <div className="flex items-center gap-1"><Clock className="size-3" />{s.etaHours} h</div>
                <div>{fmtMoney(s.cost)}</div>
                <div className="flex items-center gap-1"><MapPin className="size-3" />{s.distanceKm} km</div>
              </div>
              <Button size="sm" className="mt-3 w-full" onClick={() => toast.success(`Solicitud enviada a ${s.name}`, { description: `Cotización para ${providerContext}` })}>
                <Send className="size-3" /> Enviar solicitud de cotización
              </Button>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
