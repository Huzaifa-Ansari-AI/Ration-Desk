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

  it("R18-a: refuses same family in same month and makes no state change", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());
    // Enough stock for two small packages, but second attempt in same month must be refused.
    stockForSmallPackage(desk);
    stockForSmallPackage(desk);

    const first = desk.distribute("42101-1234567-1", "2026-12-01");
    expect(first.ok).toBe(true);

    const before = desk.getData();
    const second = desk.distribute("42101-1234567-1", "2026-12-31");

    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toMatch(/already|month|once/i);
    }
    expect(desk.getData()).toEqual(before);
  });

  it("R18-b: allows same family in next month", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());
    stockForSmallPackage(desk);
    stockForSmallPackage(desk);

    const nov = desk.distribute("42101-1234567-1", "2026-11-30");
    const dec = desk.distribute("42101-1234567-1", "2026-12-01");

    expect(nov.ok).toBe(true);
    expect(dec.ok).toBe(true);
  });

  it("R19-a: refuses when any item is insufficient and leaves stock/records unchanged", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ members: 5, income: 40000 })); // Large package
    desk.addStock("flour", 19); // one short for Large package
    desk.addStock("rice", 10);
    desk.addStock("sugar", 4);
    desk.addStock("oil", 4);
    desk.addStock("daal", 4);

    const before = desk.getData();
    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/stock|not enough|insufficient/i);
    }
    expect(desk.getData()).toEqual(before);
  });

  it("R19-b: succeeds when stock exactly equals needed package", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ members: 5, income: 40000 })); // Large package
    desk.addStock("flour", 20);
    desk.addStock("rice", 10);
    desk.addStock("sugar", 4);
    desk.addStock("oil", 4);
    desk.addStock("daal", 4);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R20-a: successful distribution deducts correct package amounts from stock", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ members: 4, income: 32000 })); // Small package
    desk.addStock("flour", 15);
    desk.addStock("rice", 8);
    desk.addStock("sugar", 5);
    desk.addStock("oil", 3);
    desk.addStock("daal", 4);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    expect(desk.getStock()).toEqual({
      flour: 5,
      rice: 3,
      sugar: 3,
      oil: 1,
      daal: 2,
    });
  });

  it("R21-a: successful distribution returns a slip number", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());
    stockForSmallPackage(desk);

    const result = desk.distribute("42101-1234567-1", "2026-12-14");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.slip).toBe("SLIP-0001");
    }
  });

  it("R21-b: two successful distributions get unique slip numbers", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1" }));
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Bilal Ahmed", phone: "03001234568" }));
    stockForSmallPackage(desk);
    stockForSmallPackage(desk);

    const first = desk.distribute("42101-1234567-1", "2026-12-14");
    const second = desk.distribute("42101-1234567-2", "2026-12-14");

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.slip).not.toBe(second.slip);
    }
  });

  it("R21-c: slip counter persists after getData() restore", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1" }));
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Bilal Ahmed", phone: "03001234568" }));
    stockForSmallPackage(desk);
    stockForSmallPackage(desk);

    const first = desk.distribute("42101-1234567-1", "2026-12-14");
    expect(first.ok).toBe(true);

    const restored = createRationDesk(desk.getData());
    const second = restored.distribute("42101-1234567-2", "2026-12-14");

    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.slip).toBe("SLIP-0001");
      expect(second.slip).toBe("SLIP-0002");
    }
  });

  it("date-edge-a: refuses invalid date format/value with clear error and no state change", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());
    stockForSmallPackage(desk);

    const before = desk.getData();
    const result = desk.distribute("42101-1234567-1", "2026-12-32");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/date|invalid/i);
    }
    expect(desk.getData()).toEqual(before);
  });
});
