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
});
