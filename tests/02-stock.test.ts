import { describe, expect, it } from "vitest";
import { createRationDesk } from "../lib/ration-desk";

describe("Feature 2: Stock", () => {
  it("R11-a: new desk starts with zero stock for all items", () => {
    const desk = createRationDesk();

    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R12-a: adds valid stock quantity for an item", () => {
    const desk = createRationDesk();

    const result = desk.addStock("flour", 10);

    expect(result).toEqual({ ok: true });
    expect(desk.getStock().flour).toBe(10);
  });

  it("R12-b: refuses invalid quantity and leaves stock unchanged", () => {
    const desk = createRationDesk();

    const zero = desk.addStock("flour", 0);
    const negative = desk.addStock("flour", -5);
    const decimal = desk.addStock("flour", 2.5);
    const notNumber = desk.addStock("flour", Number.NaN);

    for (const result of [zero, negative, decimal, notNumber]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/quantity|whole number|above 0/i);
      }
    }

    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R12-c: refuses unknown item with clear error and leaves stock unchanged", () => {
    const desk = createRationDesk();

    const result = desk.addStock("wheat", 10);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/item|unknown/i);
    }

    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R13-a: gives Small package for a family with 4 members", () => {
    const desk = createRationDesk();

    desk.registerFamily({
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Korangi",
      members: 4,
      income: 32000,
    });
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual({
        flour: 10,
        rice: 5,
        sugar: 2,
        oil: 2,
        daal: 2,
      });
    }
  });

  it("R13-b: gives Large package for a family with 5 members", () => {
    const desk = createRationDesk();

    desk.registerFamily({
      name: "Bilal Ahmed",
      cnic: "42101-1234567-2",
      phone: "03001234568",
      area: "Lyari",
      members: 5,
      income: 40000,
    });
    desk.addStock("flour", 20);
    desk.addStock("rice", 10);
    desk.addStock("sugar", 4);
    desk.addStock("oil", 4);
    desk.addStock("daal", 4);

    const result = desk.distribute("42101-1234567-2", "2026-12-14");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual({
        flour: 20,
        rice: 10,
        sugar: 4,
        oil: 4,
        daal: 4,
      });
    }
  });

  it("R14-a: lists items below Large-package amount as low stock", () => {
    const desk = createRationDesk();

    desk.addStock("flour", 19);
    desk.addStock("rice", 9);
    desk.addStock("sugar", 3);
    desk.addStock("oil", 3);
    desk.addStock("daal", 3);

    expect([...desk.getLowStockItems()].sort()).toEqual(["daal", "flour", "oil", "rice", "sugar"]);
  });

  it("R14-b: does not list items at or above Large-package amount as low stock", () => {
    const desk = createRationDesk();

    desk.addStock("flour", 20);
    desk.addStock("rice", 10);
    desk.addStock("sugar", 4);
    desk.addStock("oil", 4);
    desk.addStock("daal", 4);

    expect(desk.getLowStockItems()).toEqual([]);
  });

  it("R15-a: failed/invalid stock-affecting action leaves stock unchanged and never negative", () => {
    const desk = createRationDesk();

    desk.registerFamily({
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Korangi",
      members: 5,
      income: 20000,
    });
    desk.addStock("flour", 10);
    desk.addStock("rice", 10);
    desk.addStock("sugar", 10);
    desk.addStock("oil", 10);
    desk.addStock("daal", 10);

    const before = desk.getStock();
    const result = desk.distribute("42101-1234567-1", "2026-12-14"); // Large package needs more flour/rice than available

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/stock|not enough|insufficient/i);
    }
    expect(desk.getStock()).toEqual(before);
    for (const qty of Object.values(desk.getStock())) {
      expect(qty).toBeGreaterThanOrEqual(0);
    }
  });
});
