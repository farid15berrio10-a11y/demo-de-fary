import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import {
  FAULT_PART,
  PUMP_PART_INFO,
  PUMP_PARTS_ORDER,
  SEED_FAULT_REPORTS,
} from "@/lib/pump3d-data";
import { routeTree } from "@/routeTree.gen";

describe("Pump 3D integration", () => {
  it("contains all 13 pump parts and full bearing fault metadata", () => {
    expect(PUMP_PARTS_ORDER).toHaveLength(13);
    for (const id of PUMP_PARTS_ORDER) {
      expect(PUMP_PART_INFO[id].title.length).toBeGreaterThan(0);
      expect(PUMP_PART_INFO[id].specs.length).toBeGreaterThan(0);
    }

    const bearing = PUMP_PART_INFO[FAULT_PART];
    expect(bearing.fault).toContain("FALLA SIMULADA ACTIVA");
    expect(bearing.docs?.length).toBe(4);
    expect(bearing.commerce?.length).toBe(3);
    expect(bearing.history?.length).toBe(4);
    expect(SEED_FAULT_REPORTS.length).toBe(2);
  });

  it("matches /planta and /despiece routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/planta").at(-1)?.routeId).not.toBe(rootRouteId);
    expect(router.matchRoutes("/despiece").at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
