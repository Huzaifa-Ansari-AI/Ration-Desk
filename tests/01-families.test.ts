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
});
