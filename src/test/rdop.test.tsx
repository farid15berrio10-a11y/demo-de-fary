import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Comparison } from "@/components/rdop/Comparison";
import { Materials } from "@/components/rdop/Materials";
import { materials, matchMaterials, monthly, months, policies, totals } from "@/lib/rdop";
import { routeTree } from "@/routeTree.gen";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RDOP · histórico sintético", () => {
  it("enlaza la página y distingue los 10 materiales nuevos de los saldos en cero", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/rdop").at(-1)?.routeId).toBe("/rdop");
    expect(materials).toHaveLength(100);
    expect(new Set(materials.map((m) => m.id)).size).toBe(100);
    expect(months).toHaveLength(60);
    expect(materials.filter((m) => m.series === null)).toHaveLength(10);
    for (const m of materials) {
      if (m.series) for (const values of Object.values(m.series)) expect(values).toHaveLength(60);
    }
    expect(totals(monthly(matchMaterials("MAT-018", "Todas"), 60))).toBeNull();
    expect(
      totals([{ month: "2026-11", stock: 0, transit: 0, demand: 0, served: 0, shortages: 0 }])
        ?.service,
    ).toBeNull();
  });

  it("reconcilia la P0 observada con la hoja histórica, ponderando el servicio por COP", () => {
    const observed = policies.P0_obs;
    const rows = monthly(materials, 12);
    expect(rows[0]?.month).toBe("2025-12");
    expect(rows.at(-1)?.month).toBe("2026-11");
    const all = totals(rows)!;
    expect(Math.round(all.average / 1e6)).toBe(observed.average);
    expect(Math.round(all.stock / 1e6)).toBe(observed.closing);
    expect(Math.round(all.transit / 1e6)).toBe(1785);
    expect(all.service).toBeCloseTo(observed.service, 1);
    const ab = totals(monthly(matchMaterials("", "AB"), 12))!;
    expect(ab.service).toBeCloseTo(observed.serviceAB, 1);
    expect(ab.shortages).toBe(observed.stockoutsAB);
    const idle = matchMaterials("", "ABC").filter(
      (m) =>
        m.series && m.series.stock.at(-1)! > 0 && m.series.served.slice(-6).every((n) => n === 0),
    );
    expect(idle).toHaveLength(15);
    expect(Math.round(totals(monthly(idle, 6))!.stock / 1e6)).toBe(356);
  });

  it("cambia de periodo y de política sin ocultar el aumento de P1", () => {
    render(<Comparison />);
    expect(screen.getByText("315 M COP")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "P1" }));
    expect(screen.getByText("0,48 % más capital inmovilizado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Al cierre" }));
    expect(screen.getByText("930 M COP")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "P2" }));
    expect(screen.getByText("1.437 M COP")).toBeInTheDocument();
  });

  it("filtra, descarga el periodo elegido y distingue búsquedas sin resultados de materiales sin historia", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    render(<Materials />);
    const search = screen.getByRole("searchbox");
    const filter = (value: string) => fireEvent.change(search, { target: { value } });
    filter("sello mecanico");
    expect(screen.getByText("MAT-001")).toBeInTheDocument();
    fireEvent.click(screen.getByText("MAT-001"));
    expect(search).toHaveValue("MAT-001");
    fireEvent.click(screen.getByRole("button", { name: "60 meses" }));
    const csv = screen.getByRole("link", { name: "Exportar serie CSV" }).getAttribute("href")!;
    const lines = decodeURIComponent(csv).split("\r\n");
    expect(lines).toHaveLength(61);
    expect(lines[1]).toMatch(/^2021-12;/);
    expect(lines.at(-1)).toMatch(/^2026-11;/);
    filter("MAT-018");
    expect(screen.getByText(/Datos insuficientes/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /CSV/ })).not.toBeInTheDocument();
    filter("MAT-999");
    expect(screen.getByText(/Ningún material/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Limpiar filtros"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "AB" } });
    expect(screen.getByRole("status")).toHaveTextContent("40 materiales");
  });
});
