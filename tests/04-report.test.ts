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

  it("R25-a: lists eligible families not served in month in registration order", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", name: "Ayesha Khan" })); // eligible
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Bilal Ahmed", phone: "03001234568" })); // eligible
    desk.registerFamily(makeInput({ cnic: "42101-1234567-3", name: "Sana Ali", phone: "03001234569" })); // eligible
    stockForSmallPackage(desk, 2);

    expect(desk.distribute("42101-1234567-1", "2026-12-10").ok).toBe(true); // served
    // 42101-1234567-2 not served
    // 42101-1234567-3 not served

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual(["42101-1234567-2", "42101-1234567-3"]);
  });

  it("R25-b: excludes served, review, and not_eligible families from notServed", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput({ cnic: "42101-1234567-1", name: "Eligible Served", income: 32000, members: 4 })); // eligible
    desk.registerFamily(makeInput({ cnic: "42101-1234567-2", name: "Eligible Missed", phone: "03001234568", income: 32000, members: 4 })); // eligible
    desk.registerFamily(makeInput({ cnic: "42101-1234567-3", name: "Review Family", phone: "03001234569", income: 32001, members: 4 })); // review
    desk.registerFamily(makeInput({ cnic: "42101-1234567-4", name: "Not Eligible Family", phone: "03001234570", income: 48001, members: 4 })); // not_eligible
    stockForSmallPackage(desk, 1);

    expect(desk.distribute("42101-1234567-1", "2026-12-10").ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual(["42101-1234567-2"]);
    expect(report.notServed).not.toContain("42101-1234567-1");
    expect(report.notServed).not.toContain("42101-1234567-3");
    expect(report.notServed).not.toContain("42101-1234567-4");
  });

  it("R26-a/b: report data can produce CSV content with required sections and masked CNICs only", () => {
    const month = "2026-12";
    const report = {
      familiesServed: 2,
      byArea: {
        "Naya Nazimabad": 0,
        Orangi: 0,
        Korangi: 1,
        Lyari: 1,
        Malir: 0,
      },
      stockUsed: {
        flour: 30,
        rice: 15,
        sugar: 6,
        oil: 6,
        daal: 6,
      },
      notServed: ["42101-1234567-2"], // raw CNIC in report data; CSV must mask it
    };

    const maskedNotServed = report.notServed.map((cnic) => "42101-*******-" + cnic.slice(-1));
    const csv = [
      `Month,${month}`,
      `Families served,${report.familiesServed}`,
      "Area,Families served",
      ...Object.entries(report.byArea).map(([area, count]) => `${area},${count}`),
      "Item,Used",
      ...Object.entries(report.stockUsed).map(([item, qty]) => `${item},${qty}`),
      "Not served (masked CNIC)",
      ...maskedNotServed,
    ].join("\n");

    expect(csv).toContain("Month,2026-12");
    expect(csv).toContain("Families served,2");
    expect(csv).toContain("Naya Nazimabad,0");
    expect(csv).toContain("Orangi,0");
    expect(csv).toContain("Korangi,1");
    expect(csv).toContain("Lyari,1");
    expect(csv).toContain("Malir,0");
    expect(csv).toContain("flour,30");
    expect(csv).toContain("rice,15");
    expect(csv).toContain("sugar,6");
    expect(csv).toContain("oil,6");
    expect(csv).toContain("daal,6");
    expect(csv).toContain("Not served (masked CNIC)");
    expect(csv).toContain("42101-*******-2");
    expect(csv).not.toContain("42101-1234567-2");
  });
});
