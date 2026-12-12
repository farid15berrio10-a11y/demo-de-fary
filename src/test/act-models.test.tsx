import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AppStateProvider, useAppState } from "@/lib/store";
import { models, type ModelRef, useModel } from "@/lib/model-catalog";
import { useFaultReports } from "@/components/app/FaultReportModals";
import { machines } from "@/lib/data";
import { materials } from "@/lib/rdop";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function inspect(ref: ModelRef) {
  return renderHook(
    () => ({ model: useModel(), part: useAppState().selectedPartId, ...useFaultReports() }),
    { wrapper: ({ children }) => <AppStateProvider initialRef={ref}>{children}</AppStateProvider> },
  );
}

it("separa los folios, las evidencias y el estado de los tres modelos", () => {
  const records = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => records.set(key, value),
  });
  const pump = inspect("ACT-014");
  expect(pump.result.current.part).toBe("rodamiento");
  expect(pump.result.current.openCount).toBe(1);
  pump.unmount();
  const motor = inspect("ACT-012");
  expect(motor.result.current.part).toBe("motor");
  expect(motor.result.current.reports).toEqual([]);
  act(() => {
    motor.result.current.addReport({
      pieza: "terminal",
      tipo: "Otro",
      prioridad: "Media",
      autor: "Demo",
      descripcion: "Registro de prueba solo para el motor.",
      evidencias: [{ nombre: "registro.txt", tipo: "text/plain", tamano: 1, dataUrl: null }],
    });
  });
  const folio = motor.result.current.reports[0]!.folio;
  act(() => motor.result.current.advanceReport(folio));
  expect([...records.keys()]).toEqual([models["ACT-012"].storageKey]);
  motor.unmount();
  const reopened = inspect("ACT-012");
  expect(reopened.result.current.reports[0]).toMatchObject({
    estado: "En revisión",
    pieza: "terminal",
    evidencias: [{ nombre: "registro.txt" }],
  });
  act(() => reopened.result.current.deleteReport(folio));
  expect(reopened.result.current.openCount).toBe(0);
  expect(inspect("BS-2950").result.current.reports).toEqual(models["BS-2950"].reports);
  expect(inspect("ACT-014").result.current.reports).toEqual(models["ACT-014"].reports);
});

it("conecta las fichas ACT con las referencias del catálogo de bodegas", () => {
  for (const ref of ["ACT-012", "ACT-014"] as const) {
    const m = machines.find((item) => item.ref === ref)!;
    const material = materials.find((item) => item.id === m.spareRef)!;
    expect(material.id).toBe(ref.replace("ACT", "MAT"));
    expect(material.series?.stock.at(-1)).toBe(0);
    expect(material.series?.transit.at(-1)).toBe(2);
    expect(m.etaHours / 24).toBe(ref === "ACT-012" ? 163 : 114);
    const model = models[ref];
    for (const id of model.parts) expect(model.info[id].specs.length).toBeGreaterThan(0);
    const primary = model.info[model.primary];
    expect(primary.docs?.length).toBeGreaterThan(0);
    expect(primary.commerce?.length).toBeGreaterThan(0);
    expect(primary.history?.length).toBeGreaterThan(0);
  }
});
