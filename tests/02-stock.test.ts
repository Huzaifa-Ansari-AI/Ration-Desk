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
});
