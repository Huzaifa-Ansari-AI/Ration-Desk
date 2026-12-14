import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput } from "../lib/ration-desk";

const baseFamily: FamilyInput = {
  name: "Ayesha Khan",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Korangi",
  members: 4,
  income: 32000, // eligible (8000 per person)
};

function makeInput(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return { ...baseFamily, ...overrides };
}

function stockForSmallPackage(desk: ReturnType<typeof createRationDesk>) {
  desk.addStock("flour", 10);
  desk.addStock("rice", 5);
  desk.addStock("sugar", 2);
  desk.addStock("oil", 2);
  desk.addStock("daal", 2);
}

describe("Feature 3: Distribution", () => {
  it("R16-a: eligible registered family can receive ration", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());
    stockForSmallPackage(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.slip).toMatch(/^SLIP-\d+$/);
      expect(result.package).toEqual({
        flour: 10,
        rice: 5,
        sugar: 2,
        oil: 2,
        daal: 2,
      });
    }
  });

  it("R16-b: review family is refused with clear error", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ income: 32001, members: 4 })); // just above 8000/person => review
    stockForSmallPackage(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/review|not eligible|eligible/i);
    }
  });

  it("R16-c: not_eligible family is refused with clear error", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ income: 48001, members: 4 })); // above 12000/person => not_eligible
    stockForSmallPackage(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not eligible|eligible/i);
    }
  });

  it("R17-a: unregistered CNIC is refused with clear error", () => {
    const desk = createRationDesk();
    stockForSmallPackage(desk);

    const result = desk.distribute("42101-9999999-9", "2026-12-14");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not registered|cnic/i);
    }
  });

  it("R17-b: refused distributions make no state changes", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", income: 32001, members: 4 })); // review
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", income: 48001, members: 4 })); // not_eligible
    stockForSmallPackage(desk);

    const before = desk.getData();

    const reviewResult = desk.distribute("42101-1234567-1", "2026-12-14");
    const notEligibleResult = desk.distribute("42101-1234567-2", "2026-12-14");
    const unregisteredResult = desk.distribute("42101-9999999-9", "2026-12-14");

    expect(reviewResult.ok).toBe(false);
    expect(notEligibleResult.ok).toBe(false);
    expect(unregisteredResult.ok).toBe(false);
    expect(desk.getData()).toEqual(before);
    expect(desk.getStock()).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
  });
});
