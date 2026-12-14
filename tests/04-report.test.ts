import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput } from "../lib/ration-desk";

const baseFamily: FamilyInput = {
  name: "Ayesha Khan",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Korangi",
  members: 4,
  income: 32000, // eligible
};

function makeInput(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return { ...baseFamily, ...overrides };
}

function stockForSmallPackage(desk: ReturnType<typeof createRationDesk>, times = 1) {
  for (let i = 0; i < times; i++) {
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);
  }
}

describe("Feature 4: Monthly report", () => {
  it("R22-a: counts families served in the requested month", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", area: "Korangi" }));
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Bilal Ahmed", phone: "03001234568", area: "Lyari" }));
    desk.registerFamily(makeInput({ cnic: "42101-1234567-3", name: "Sana Ali", phone: "03001234569", area: "Korangi" }));
    stockForSmallPackage(desk, 3);

    expect(desk.distribute("42101-1234567-1", "2026-12-01").ok).toBe(true);
    expect(desk.distribute("42101-1234567-2", "2026-12-15").ok).toBe(true);
    expect(desk.distribute("42101-1234567-3", "2026-12-28").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(3);
  });

  it("R23-a: includes all areas with counts and zeros for unserved areas", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", area: "Korangi" }));
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Bilal Ahmed", phone: "03001234568", area: "Lyari" }));
    stockForSmallPackage(desk, 2);

    expect(desk.distribute("42101-1234567-1", "2026-12-01").ok).toBe(true);
    expect(desk.distribute("42101-1234567-2", "2026-12-15").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 0,
      Korangi: 1,
      Lyari: 1,
      Malir: 0,
    });
  });

  it("R24-a: includes stock used for all items with zeros when none used", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", area: "Korangi" }));
    stockForSmallPackage(desk, 1);

    // Distribution in a different month; requested month has no distributions.
    expect(desk.distribute("42101-1234567-1", "2026-11-15").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });
});
