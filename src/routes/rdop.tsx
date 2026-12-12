import { createFileRoute } from "@tanstack/react-router";
import { Download, ExternalLink } from "lucide-react";
import { PageHeader, SubTabs } from "@/components/app/SubTabs";
import { Button } from "@/components/ui/button";
import { Comparison } from "@/components/rdop/Comparison";
import { Materials } from "@/components/rdop/Materials";
import { Opportunities, Validation } from "@/components/rdop/Analysis";
import { materials, repository, run, source } from "@/lib/rdop";
import { pickTab, tabSearch } from "@/lib/tabs";

const tabs = [
  { id: "comparacion", label: "Comparación" },
  { id: "materiales", label: "Materiales", count: materials.length },
  { id: "oportunidades", label: "Oportunidades" },
  { id: "validacion", label: "Validación" },
];
export const Route = createFileRoute("/rdop")({
  validateSearch: (s: Record<string, unknown>) => ({
    ...tabSearch(s),
    ...(typeof s["material"] === "string" ? { material: s["material"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Inventarios RDOP · PetroTwin" },
      {
        name: "description",
        content:
          "Comparación de capital y servicio, histórico de materiales y validación con datos sintéticos del reto de bodegas.",
      },
    ],
  }),
  component: Rdop,
});

function Rdop() {
  const material = Route.useSearch().material ?? "";
  const tab = pickTab(
    Route.useSearch().tab,
    tabs.map((t) => t.id),
  );
  const navigate = Route.useNavigate();
  return (
    <div className="mx-auto max-w-7xl pb-8">
      <PageHeader
        title="Inventarios RDOP"
        subtitle="Reto de bodegas y materiales · Datos 100 % sintéticos"
      >
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={repository} target="_blank" rel="noreferrer">
              Código RDOP <ExternalLink />
            </a>
          </Button>
          <Button asChild size="sm">
            <a href="/Informe_RDOP.docx" download="Informe_RDOP.docx">
              <Download />
              Informe Word
            </a>
          </Button>
        </div>
      </PageHeader>
      <div className="px-4 sm:px-6">
        <SubTabs tabs={tabs} value={tab} onChange={(id) => navigate({ search: { tab: id } })} />
        <div className="mt-5 space-y-4">
          {tab === "comparacion" && (
            <>
              <p className="text-sm text-muted-foreground">
                Prueba de diciembre de 2025 a noviembre de 2026 · 90 materiales con histórico ·
                Valores en millones de COP
              </p>
              <Comparison />
            </>
          )}
          {tab === "materiales" && <Materials key={material} initialQuery={material} />}
          {tab === "oportunidades" && <Opportunities />}
          {tab === "validacion" && <Validation />}
        </div>
        <footer className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
          <span>Corrida {run}</span>
          <a href={source + "/docs/guion_demo.md"} className="text-primary hover:underline">
            Guion de la demo
          </a>
          <a href={source + "/analytics/kpis.py"} className="text-primary hover:underline">
            Fórmulas de indicadores
          </a>
          <a
            href={repository + "/releases/tag/results-" + run}
            className="text-primary hover:underline"
          >
            Resultados publicados
          </a>
        </footer>
      </div>
    </div>
  );
}
