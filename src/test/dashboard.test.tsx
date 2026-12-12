import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { operationsImpact, stockByCategory } from "@/lib/dashboard";
import { OperationsImpact } from "@/components/dashboard/OperationsImpact";
import { InventoryImpact } from "@/components/dashboard/InventoryImpact";
import { inventory } from "@/lib/data";
import type { ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

afterEach(cleanup);

describe("Dashboard ejecutivo", () => {
  it.each([
    ["year", 847, 246, 601, 70.96, 4932000],
    ["half", 423, 87, 336, 79.43, 3222000],
    ["quarter", 210, 36, 174, 82.86, 1800000],
  ] as const)(
    "calcula el impacto de %s sobre la misma ventana",
    (period, reactive, predictive, recovered, rate, protectedCapital) => {
      const data = operationsImpact(period);
      expect(data).toMatchObject({ reactive, predictive, recovered, protectedCapital });
      expect(data.rate).toBeCloseTo(rate, 2);
      expect(data.perMonth).toBeCloseTo(recovered / data.months.length);
      expect(data.months.at(-1)?.mes).toBe("Dic");
    },
  );

  it("compara horas por mes, cambia la ventana y conserva el periodo al ver el desglose", () => {
    const onDetail = vi.fn();
    const { rerender } = render(<OperationsImpact detail={false} onDetail={onDetail} />);
    expect(screen.getByText("601 h")).toBeVisible();
    expect(screen.getByText("71,0 % menos")).toBeVisible();
    const months = within(screen.getByRole("group", { name: "Seleccionar mes" }));
    expect(months.getAllByRole("button")).toHaveLength(12);
    fireEvent.click(months.getByRole("button", { name: /Ene,/ }));
    expect(screen.getByText("32 h menos")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "3 meses" }));
    expect(months.queryByRole("button", { name: /Ene,/ })).not.toBeInTheDocument();
    expect(screen.getByText("174 h")).toBeVisible();
    expect(screen.getByText("59 h menos")).toBeVisible();
    fireEvent.focus(screen.getByRole("button", { name: /Nov,/ }));
    expect(screen.getByText("60 h menos")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Ver desglose/ }));
    expect(onDetail).toHaveBeenCalledOnce();
    rerender(<OperationsImpact detail onDetail={onDetail} />);
    const table = within(screen.getByRole("table"));
    expect(table.getAllByRole("row")).toHaveLength(5);
    expect(table.getByText("174 h")).toBeVisible();
    expect(table.getByText("82,9 %")).toBeVisible();
  });

  it("distingue las políticas de RDOP y señala el aumento de capital de P1", () => {
    render(<InventoryImpact />);
    expect(screen.getByText("315 M COP")).toHaveTextContent("Disminuye");
    expect(screen.getByText("3,1 pp")).toBeVisible();
    expect(screen.getByText("36,4 %")).toBeVisible();
    expect(screen.getByText("65,5 %")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "P1 estadística" }));
    expect(screen.getByText("21 M COP")).toHaveTextContent("Aumenta");
    expect(screen.getByText("4,5 pp")).toBeVisible();
    expect(screen.getByText("45,5 %")).toBeVisible();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/rdop");
  });

  it("valora las existencias por categoría sin contar una unidad adicional", () => {
    expect(stockByCategory.reduce((sum, c) => sum + c.value, 0)).toBe(
      inventory.reduce((sum, i) => sum + i.qty * i.unitCost, 0),
    );
  });
});
