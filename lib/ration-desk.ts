/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

type StoredFamily = {
  name: string;
  cnic: string;
  phone: string;
  area: Area;
  members: number;
  income: number;
  status: Status;
};

type StoredDistribution = {
  cnic: string;
  date: string;
  month: string;
  area: Area;
  package: Record<Item, number>;
  slip: string;
};

type StoredData = {
  families: StoredFamily[];
  stock: Record<Item, number>;
  distributions: StoredDistribution[];
  nextSlip: number;
};

const CNIC_PATTERN = /^\d{5}-\d{7}-\d$/;
const PHONE_PATTERN = /^03\d{9}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

const SMALL_PACKAGE: Record<Item, number> = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE_PACKAGE: Record<Item, number> = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

function packageForMembers(members: number): Record<Item, number> {
  return members <= 4 ? { ...SMALL_PACKAGE } : { ...LARGE_PACKAGE };
}

function isValidDateString(date: string): boolean {
  if (!DATE_PATTERN.test(date)) return false;
  const [yearStr, monthStr, dayStr] = date.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

function isValidMonthString(month: string): boolean {
  if (!MONTH_PATTERN.test(month)) return false;
  const monthNum = Number(month.slice(5, 7));
  return monthNum >= 1 && monthNum <= 12;
}

function monthFromDate(date: string): string {
  return date.slice(0, 7);
}

function formatSlipNumber(n: number): string {
  return `SLIP-${String(n).padStart(4, "0")}`;
}

function emptyStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Number.isInteger(value);
}

function isArea(value: string): value is Area {
  return (AREAS as readonly string[]).includes(value);
}

function isItem(value: string): value is Item {
  return (ITEMS as readonly string[]).includes(value);
}

function calculateStatus(members: number, income: number): Status {
  const perPerson = income / members;
  if (perPerson <= 8000) return "eligible";
  if (perPerson <= 12000) return "review";
  return "not_eligible";
}

function normalizeName(name: string): string {
  return name.trim();
}

function isValidCnic(cnic: string): boolean {
  return CNIC_PATTERN.test(cnic);
}

function isValidPhone(phone: string): boolean {
  return PHONE_PATTERN.test(phone);
}

function cloneStock(stock: Record<Item, number>): Record<Item, number> {
  return { flour: stock.flour, rice: stock.rice, sugar: stock.sugar, oil: stock.oil, daal: stock.daal };
}

function defaultData(): StoredData {
  return {
    families: [],
    stock: emptyStock(),
    distributions: [],
    nextSlip: 1,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toStoredFamily(value: unknown): StoredFamily | null {
  if (!isRecord(value)) return null;
  const name = value.name;
  const cnic = value.cnic;
  const phone = value.phone;
  const area = value.area;
  const members = value.members;
  const income = value.income;
  const status = value.status;
  if (typeof name !== "string" || typeof cnic !== "string" || typeof phone !== "string") return null;
  if (typeof area !== "string" || !isArea(area)) return null;
  if (!isWholeNumber(members) || !isWholeNumber(income)) return null;
  if (status !== "eligible" && status !== "review" && status !== "not_eligible") return null;
  return { name, cnic, phone, area, members, income, status };
}

function toStoredDistribution(value: unknown): StoredDistribution | null {
  if (!isRecord(value)) return null;
  const cnic = value.cnic;
  const date = value.date;
  const month = value.month;
  const area = value.area;
  const slip = value.slip;
  const pkg = value.package;
  if (typeof cnic !== "string" || typeof date !== "string" || typeof month !== "string" || typeof slip !== "string") {
    return null;
  }
  if (typeof area !== "string" || !isArea(area) || !isRecord(pkg)) return null;
  const parsedPackage = emptyStock();
  for (const item of ITEMS) {
    const qty = pkg[item];
    if (!isWholeNumber(qty) || qty < 0) return null;
    parsedPackage[item] = qty;
  }
  return { cnic, date, month, area, package: parsedPackage, slip };
}

function restoreData(saved?: DeskData): StoredData {
  if (!isRecord(saved)) return defaultData();

  const familiesRaw = saved.families;
  const stockRaw = saved.stock;
  const distributionsRaw = saved.distributions;
  const nextSlipRaw = saved.nextSlip;

  const families = Array.isArray(familiesRaw)
    ? familiesRaw.map(toStoredFamily).filter((family): family is StoredFamily => family !== null)
    : [];

  const stock = emptyStock();
  if (isRecord(stockRaw)) {
    for (const item of ITEMS) {
      const qty = stockRaw[item];
      if (isWholeNumber(qty) && qty >= 0) {
        stock[item] = qty;
      }
    }
  }

  const distributions = Array.isArray(distributionsRaw)
    ? distributionsRaw
        .map(toStoredDistribution)
        .filter((distribution): distribution is StoredDistribution => distribution !== null)
    : [];

  const nextSlip = isWholeNumber(nextSlipRaw) && nextSlipRaw > 0 ? nextSlipRaw : 1;

  return { families, stock, distributions, nextSlip };
}

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  const match = cnic.match(/^(\d{5})-\d{7}-(\d)$/);
  if (!match) {
    return "*****-*******-*";
  }
  return `${match[1]}-*******-${match[2]}`;
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const state = restoreData(saved);

  return {
    registerFamily(input: FamilyInput): Result<{ status: Status }> {
      const name = normalizeName(input.name);
      if (!name) {
        return { ok: false, error: "Name is required." };
      }
      if (!isValidCnic(input.cnic)) {
        return { ok: false, error: "CNIC must look like 42101-1234567-1." };
      }
      if (!isValidPhone(input.phone)) {
        return { ok: false, error: "Phone must be 11 digits and start with 03." };
      }
      if (!isArea(input.area)) {
        return { ok: false, error: "Area must be one of the allowed areas." };
      }
      if (!isWholeNumber(input.members) || input.members < 1 || input.members > 20) {
        return { ok: false, error: "Members must be a whole number from 1 to 20." };
      }
      if (!isWholeNumber(input.income) || input.income < 0) {
        return { ok: false, error: "Income must be a whole number of rupees (0 or more)." };
      }
      if (state.families.some((family) => family.cnic === input.cnic)) {
        return { ok: false, error: "This CNIC is already registered." };
      }

      const status = calculateStatus(input.members, input.income);
      state.families.push({
        name,
        cnic: input.cnic,
        phone: input.phone,
        area: input.area,
        members: input.members,
        income: input.income,
        status,
      });

      return { ok: true, status };
    },

    getFamily(cnic: string): Family | undefined {
      const family = state.families.find((entry) => entry.cnic === cnic);
      if (!family) return undefined;
      return { ...family };
    },

    addStock(item: string, quantity: number): Result {
      if (!isItem(item)) {
        return { ok: false, error: "Item must be one of: flour, rice, sugar, oil, daal." };
      }
      if (!isWholeNumber(quantity) || quantity <= 0) {
        return { ok: false, error: "Quantity must be a whole number above 0." };
      }

      state.stock[item] += quantity;
      return { ok: true };
    },

    getStock(): Record<Item, number> {
      return cloneStock(state.stock);
    },

    getLowStockItems(): Item[] {
      return ITEMS.filter((item) => state.stock[item] < LARGE_PACKAGE[item]);
    },

    distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }> {
      if (!isValidDateString(date)) {
        return { ok: false, error: "Date must be a valid date in YYYY-MM-DD format." };
      }

      const family = state.families.find((entry) => entry.cnic === cnic);
      if (!family) {
        return { ok: false, error: "This CNIC is not registered." };
      }
      if (family.status !== "eligible") {
        return { ok: false, error: "Only eligible families can receive ration." };
      }

      const month = monthFromDate(date);
      if (state.distributions.some((entry) => entry.cnic === cnic && entry.month === month)) {
        return { ok: false, error: "This family has already received ration for this month." };
      }

      const pkg = packageForMembers(family.members);
      for (const item of ITEMS) {
        if (state.stock[item] < pkg[item]) {
          return { ok: false, error: "Not enough stock for this package." };
        }
      }

      for (const item of ITEMS) {
        state.stock[item] -= pkg[item];
      }

      const slip = formatSlipNumber(state.nextSlip);
      state.nextSlip += 1;
      state.distributions.push({
        cnic,
        date,
        month,
        area: family.area,
        package: cloneStock(pkg),
        slip,
      });

      return { ok: true, slip, package: pkg };
    },

    getMonthlyReport(month: string): MonthlyReport {
      if (!isValidMonthString(month)) {
        throw new Error("Month must be in YYYY-MM format.");
      }

      const byArea = Object.fromEntries(AREAS.map((area) => [area, 0])) as Record<Area, number>;
      const stockUsed = Object.fromEntries(ITEMS.map((item) => [item, 0])) as Record<Item, number>;
      const servedCnics = new Set<string>();

      for (const distribution of state.distributions) {
        if (distribution.month !== month) continue;
        servedCnics.add(distribution.cnic);
        byArea[distribution.area] += 1;
        for (const item of ITEMS) {
          stockUsed[item] += distribution.package[item];
        }
      }

      const notServed = state.families
        .filter((family) => family.status === "eligible" && !servedCnics.has(family.cnic))
        .map((family) => family.cnic);

      return {
        familiesServed: servedCnics.size,
        byArea,
        stockUsed,
        notServed,
      };
    },

    getData(): DeskData {
      return {
        families: state.families.map((family) => ({ ...family })),
        stock: cloneStock(state.stock),
        distributions: state.distributions.map((distribution) => ({
          ...distribution,
          package: cloneStock(distribution.package),
        })),
        nextSlip: state.nextSlip,
      };
    },
  };
}
