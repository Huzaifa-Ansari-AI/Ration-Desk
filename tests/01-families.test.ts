import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic, type FamilyInput } from "../lib/ration-desk";

function makeInput(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Ayesha Khan",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Korangi",
    members: 4,
    income: 32000,
    ...overrides,
  };
}

describe("Feature 1: Families", () => {
  it("R1-a: refuses empty or space-only head-of-family name and saves nothing", () => {
    const desk = createRationDesk();

    const empty = desk.registerFamily(makeInput({ name: "" }));
    const spaces = desk.registerFamily(makeInput({ name: "   " }));

    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error).toMatch(/name/i);
    }

    expect(spaces.ok).toBe(false);
    if (!spaces.ok) {
      expect(spaces.error).toMatch(/name/i);
    }

    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
  });

  it("R1-b: accepts a valid name (trimmed) and saves the family", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ name: "  Ayesha Khan  " }));

    expect(result).toEqual({ ok: true, status: "eligible" });

    const saved = desk.getFamily("42101-1234567-1");
    expect(saved).toBeDefined();
    expect(saved?.name).toBe("Ayesha Khan");
  });

  it("R2-a: accepts CNIC in exact format 42101-1234567-1", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ cnic: "42101-1234567-1" }));

    expect(result).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")?.cnic).toBe("42101-1234567-1");
  });

  it("R2-b: refuses wrong CNIC format with clear error and saves nothing", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ cnic: "4210112345671" }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/cnic/i);
      expect(result.error).toMatch(/42101-1234567-1/);
    }

    expect(desk.getFamily("4210112345671")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
  });

  it("R3-a: accepts phone number with 11 digits starting with 03", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ phone: "03001234567" }));

    expect(result).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")?.phone).toBe("03001234567");
  });

  it("R3-b: refuses invalid phone number with clear error and saves nothing", () => {
    const desk = createRationDesk();

    const tooShort = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", phone: "0300123456" }));
    const badPrefix = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", phone: "12345678901" }));
    const nonDigit = desk.registerFamily(makeInput({ cnic: "42101-1234567-3", phone: "03OO1234567" }));

    for (const result of [tooShort, badPrefix, nonDigit]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/phone/i);
      }
    }

    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-2")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-3")).toBeUndefined();
  });

  it("R4-a: accepts an allowed area", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ area: "Lyari" }));

    expect(result).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")?.area).toBe("Lyari");
  });

  it("R4-b: refuses unknown or empty area with clear error and saves nothing", () => {
    const desk = createRationDesk();

    const unknown = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", area: "Saddar" }));
    const empty = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", area: "" }));

    for (const result of [unknown, empty]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/area/i);
      }
    }

    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-2")).toBeUndefined();
  });

  it("R5-a: accepts members 1 and 20", () => {
    const desk = createRationDesk();

    const oneMember = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", members: 1, income: 8000 }));
    const twentyMembers = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", members: 20, income: 32000 }));

    expect(oneMember).toEqual({ ok: true, status: "eligible" });
    expect(twentyMembers).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily("42101-1234567-1")?.members).toBe(1);
    expect(desk.getFamily("42101-1234567-2")?.members).toBe(20);
  });

  it("R5-b: refuses invalid members with clear error and saves nothing", () => {
    const desk = createRationDesk();

    const zero = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", members: 0 }));
    const twentyOne = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", members: 21 }));
    const decimal = desk.registerFamily(makeInput({ cnic: "42101-1234567-3", members: 3.5 }));

    for (const result of [zero, twentyOne, decimal]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/members/i);
      }
    }

    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-2")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-3")).toBeUndefined();
  });

  it("R6-a: accepts income 0 and a whole-number income", () => {
    const desk = createRationDesk();

    const zeroIncome = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", income: 0, members: 4 }));
    const wholeIncome = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", income: 50000, members: 4 }));

    expect(zeroIncome).toEqual({ ok: true, status: "eligible" });
    expect(wholeIncome).toEqual({ ok: true, status: "not_eligible" });
    expect(desk.getFamily("42101-1234567-1")?.income).toBe(0);
    expect(desk.getFamily("42101-1234567-2")?.income).toBe(50000);
  });

  it("R6-b: refuses invalid income with clear error and saves nothing", () => {
    const desk = createRationDesk();

    const negative = desk.registerFamily(makeInput({ cnic: "42101-1234567-1", income: -1 }));
    const decimal = desk.registerFamily(makeInput({ cnic: "42101-1234567-2", income: 1500.5 }));

    for (const result of [negative, decimal]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/income/i);
      }
    }

    expect(desk.getFamily("42101-1234567-1")).toBeUndefined();
    expect(desk.getFamily("42101-1234567-2")).toBeUndefined();
  });

  it("R7-a: refuses duplicate CNIC with clear error and keeps original record unchanged", () => {
    const desk = createRationDesk();

    const first = desk.registerFamily(makeInput());
    expect(first).toEqual({ ok: true, status: "eligible" });

    const duplicate = desk.registerFamily(
      makeInput({
        name: "Different Name",
        phone: "03007654321",
        area: "Lyari",
        members: 2,
        income: 10000,
      }),
    );

    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error).toMatch(/cnic/i);
      expect(duplicate.error).toMatch(/already|registered|duplicate/i);
    }

    const saved = desk.getFamily("42101-1234567-1");
    expect(saved?.name).toBe("Ayesha Khan");
    expect(saved?.phone).toBe("03001234567");
    expect(saved?.area).toBe("Korangi");
    expect(saved?.members).toBe(4);
    expect(saved?.income).toBe(32000);
  });

  it("R8-a: marks 8000 per person as eligible", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ income: 32000, members: 4 }));

    expect(result).toEqual({ ok: true, status: "eligible" });
  });

  it("R8-b: marks just above 8000 per person as review", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ income: 32001, members: 4 }));

    expect(result).toEqual({ ok: true, status: "review" });
  });

  it("R8-c: marks 12000 per person as review", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ income: 48000, members: 4 }));

    expect(result).toEqual({ ok: true, status: "review" });
  });

  it("R8-d: marks just above 12000 per person as not_eligible", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ income: 48001, members: 4 }));

    expect(result).toEqual({ ok: true, status: "not_eligible" });
  });

  it("R9-a: masks CNIC as 42101-*******-1", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });

  it("R10-a: invalid registration saves nothing (atomic failure)", () => {
    const desk = createRationDesk();

    const result = desk.registerFamily(makeInput({ name: "", cnic: "42101-1234567-9" }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/name/i);
    }
    expect(desk.getFamily("42101-1234567-9")).toBeUndefined();
  });

  it("Isolation: two desks do not share state", () => {
    const deskA = createRationDesk();
    const deskB = createRationDesk();

    const registered = deskA.registerFamily(makeInput());

    expect(registered).toEqual({ ok: true, status: "eligible" });
    expect(deskA.getFamily("42101-1234567-1")?.name).toBe("Ayesha Khan");
    expect(deskB.getFamily("42101-1234567-1")).toBeUndefined();
  });

  it("Restore: createRationDesk(getData()) restores registered families", () => {
    const desk = createRationDesk();
    desk.registerFamily(makeInput());

    const restored = createRationDesk(desk.getData());
    const family = restored.getFamily("42101-1234567-1");

    expect(family).toBeDefined();
    expect(family?.name).toBe("Ayesha Khan");
    expect(family?.cnic).toBe("42101-1234567-1");
    expect(family?.status).toBe("eligible");
  });
});
