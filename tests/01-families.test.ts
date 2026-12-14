import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput } from "../lib/ration-desk";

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
});
