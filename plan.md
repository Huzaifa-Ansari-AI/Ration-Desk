# Plan: Ration Desk (Complete Project)

- Spec: `spec.md` (source of truth: `CLIENT-BRIEF.md`)
- Status: Draft

> This plan says HOW. It does not add new product rules. If a rule is missing or unclear, update `spec.md` first.

## 1. Approach
- Build in required order: **Feature 1 Families -> Feature 2 Stock -> Feature 3 Distribution day -> Feature 4 Monthly report**.
- Keep all business rules in `lib/ration-desk.ts` as pure, testable logic behind the existing contract (`createRationDesk`, `maskCnic`, types/constants). No React/localStorage/DB/DOM code in `lib/`.
- Use per-desk in-memory state created inside `createRationDesk()` (no module-level mutable shared state). `getData()` returns serializable state; `createRationDesk(saved)` restores it safely.
- Make every state-changing action atomic: validate everything first, then mutate state once. If any check fails, return `{ ok:false, error }` and leave state unchanged.
- UI (Next.js App Router) is thin: forms/lists/buttons call contract functions, show clear success/error messages, and display masked CNICs only. UI handles localStorage load/save and CSV download.
- For each task: read spec -> write failing test named by acceptance ID -> implement minimal logic -> run tests/build -> tick task.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | changed | Implements contract: validation, eligibility, masking, stock, distribution, report, state save/load. |
| `app/page.tsx` | changed | Main desk UI (Families, Stock, Distribution, Report sections). Calls contract only. |
| `app/globals.css` | changed (if needed) | Simple, clear styling for forms/tables/messages/warnings. |
| `tests/setup.test.ts` | existing | Smoke test; keep passing. |
| `tests/01-families.test.ts` | new | R1-R10 + family edge cases. |
| `tests/02-stock.test.ts` | new | R11-R15 + stock edge cases. |
| `tests/03-distribution.test.ts` | new | R16-R21 + atomic/month/date edge cases. |
| `tests/04-report.test.ts` | new | R22-R26 + report edge cases. |
| `spec.md` | changed | Complete project spec (what/why). |
| `plan.md` | changed | This implementation plan (how). |
| `tasks.md` | changed | Project task checklist. |
| `agent.md` / `AGENTS.md` | changed | Working rules for AI/humans. |
| `specs/01-families/*` | optional | Per-feature spec/plan/tasks if course requires. |
| `specs/02-stock/*` | optional | Per-feature spec/plan/tasks. |
| `specs/03-distribution/*` | optional | Per-feature spec/plan/tasks. |
| `specs/04-report/*` | optional | Per-feature spec/plan/tasks. |

## 3. Data

Internal state (kept inside each desk instance):

```ts
type StoredFamily = {
  name: string;
  cnic: string;      // full CNIC stored internally; UI must mask
  phone: string;
  area: Area;
  members: number;
  income: number;
  status: Status;
};

type StoredDistribution = {
  cnic: string;
  date: string;      // YYYY-MM-DD
  month: string;     // YYYY-MM
  area: Area;
  package: Record<Item, number>;
  slip: string;
};

type StoredData = {
  families: StoredFamily[];
  stock: Record<Item, number>; // all 5 items always present
  distributions: StoredDistribution[];
  nextSlip: number;            // starts at 1, increments only on success
};
```

Defaults for a fresh desk:
- `families: []`
- `stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 }`
- `distributions: []`
- `nextSlip: 1`

Persistence rules:
- `getData()` returns a plain serializable copy of state.
- `createRationDesk(saved)` uses defaults when `saved` is missing/invalid; when valid, restores families/stock/distributions/nextSlip.
- Never trust saved data shape blindly; validate minimally (types/required keys) before using it.
- UI localStorage parsing must be try/catch; corrupt JSON => start with fresh desk (no crash).

## 4. Contract behavior (exact)

| Function | Input | Output | Rules / notes |
|---|---|---|---|
| `maskCnic(cnic)` | CNIC string | masked string | R9. For valid format `42101-1234567-1` return `42101-*******-1`. If format is unexpected, do not expose the full middle digits; use a safe fallback mask. |
| `createRationDesk(saved?)` | optional saved data | `RationDesk` | Creates isolated desk state. Restores saved data when valid. |
| `registerFamily(input)` | `FamilyInput` | `Result<{status}>` | R1-R8,R10. Validate, compute status, reject duplicates, save only on success. |
| `getFamily(cnic)` | cnic | `Family \| undefined` | Returns stored family (full fields incl status). UI must mask CNIC when displaying. |
| `addStock(item, quantity)` | item name, qty | `Result` | R11,R12,R15. Known item only, whole number > 0. Atomic. |
| `getStock()` | none | `Record<Item, number>` | R11. Returns copy with all 5 items. |
| `getLowStockItems()` | none | `Item[]` | R14. Uses D3: low when stock < Large package amount for that item. |
| `distribute(cnic, date)` | cnic, `YYYY-MM-DD` | `Result<{slip, package}>` | R13,R16-R21. Atomic check-then-apply. Returns slip + package on success. |
| `getMonthlyReport(month)` | `YYYY-MM` | `MonthlyReport` | R22-R25. Includes all areas/items; not-served = eligible registered families not served that month in registration order. |
| `getData()` | none | `DeskData` | Serializable snapshot for persistence. |

## 5. Validation and business-rule details

### 5.1 Families
- **Name (R1):** trim for validation; reject empty/whitespace-only. Store trimmed name.
- **CNIC (R2):** exact regex/format `^\d{5}-\d{7}-\d$`.
- **Phone (R3):** exact regex `^03\d{9}$` (11 digits total).
- **Area (R4):** must be one of `AREAS` (exact match).
- **Members (R5):** integer, `1 <= members <= 20` (`Number.isInteger`).
- **Income (R6):** integer rupees, `>= 0` (`Number.isInteger`).
- **Duplicate (R7):** if a family with same CNIC already exists, fail with clear message. Do not mutate existing record.
- **Status (R8):** compute `perPerson = income / members`.
  - `perPerson <= 8000` => `eligible`
  - `perPerson > 8000 && perPerson <= 12000` => `review`
  - `perPerson > 12000` => `not_eligible`
- **Errors (R10):** specific messages, e.g. `Name is required`, `CNIC must look like 42101-1234567-1`, `Phone must be 11 digits and start with 03`, `Area must be one of the allowed areas`, `Members must be a whole number from 1 to 20`, `Income must be a whole number of rupees (0 or more)`, `This CNIC is already registered`.

### 5.2 Stock
- **Items (R11):** only `ITEMS` keys. Stock record always contains all 5 items.
- **addStock (R12):** item must be known; quantity must be integer > 0. Reject 0, negative, decimal, NaN, non-number.
- **Low stock (R14, D3):** compare each item to Large package amount:
  - flour < 20, rice < 10, sugar < 4, oil < 4, daal < 4 => low.
- **No negative (R15):** never deduct below 0; reject invalid add operations.

### 5.3 Packages
- Small (members 1-4): `{ flour:10, rice:5, sugar:2, oil:2, daal:2 }`
- Large (members 5+): `{ flour:20, rice:10, sugar:4, oil:4, daal:4 }`
- Return a copy (not shared mutable object).

### 5.4 Distribution (atomic)
Validate in this order (or equivalent) before mutating anything:
1. Date format valid `YYYY-MM-DD` and represents a real date; derive month `YYYY-MM`.
2. CNIC exists (R17).
3. Family is eligible (R16). If review/not eligible, refuse with clear reason.
4. Family not already served in same month (R18).
5. Compute package by family size (R13).
6. Check all stock items are sufficient (R19).

Only after all checks pass:
- deduct stock for all items
- append distribution record
- generate slip from `nextSlip` (`SLIP-0001` format) and increment `nextSlip`
- return `{ ok: true, slip, package }`

If any check fails: no stock change, no distribution record, no slip increment.

### 5.5 Report
- `month` must be valid `YYYY-MM`.
- `familiesServed`: count distributions in that month.
- `byArea`: object with every area key present; start all at 0 then count.
- `stockUsed`: object with every item key present; start all at 0 then sum package amounts from distributions in that month.
- `notServed`: CNICs of families whose status is `eligible` and who have no distribution in that month, in registration order.
- Report returns CNICs (contract type) as stored; UI must mask them when displaying. CSV export must also mask.

## 6. UI plan (thin, safe)

### Sections
- **Families:** form (name, CNIC, phone, area select, members, income), submit, clear success/error message, families table (masked CNIC, name, area, members, status).
- **Stock:** stock table for all 5 items, low-stock warning label per low item, add-stock form (item select + quantity).
- **Distribution:** CNIC + date inputs, distribute button, success shows slip + package, errors shown clearly.
- **Report:** month input, generate report button, summary/by-area/stock-used/not-served views, Download CSV button.

### UI safety rules
- Never render full CNIC. Always pass displayed CNIC through `maskCnic`.
- Do not compute eligibility/package/stock rules in UI; only call contract functions.
- Load desk from localStorage on start (`try/catch`, fallback to fresh desk).
- Save `desk.getData()` to localStorage after every successful state change.
- If saved data is corrupt, ignore it and show a non-blocking message like "Saved data could not be loaded. Starting fresh."
- CSV download is generated client-side from report data; CNIC values masked.

## 7. Test plan (must cover risks)

| ID(s) | Test focus | Test file |
|---|---|---|
| R1-a/b | name required/trimmed valid | `tests/01-families.test.ts` |
| R2-a/b | CNIC exact format | `tests/01-families.test.ts` |
| R3-a/b | phone 03 + 11 digits | `tests/01-families.test.ts` |
| R4-a/b | area allowed only | `tests/01-families.test.ts` |
| R5-a/b | members whole 1-20 | `tests/01-families.test.ts` |
| R6-a/b | income whole >= 0 | `tests/01-families.test.ts` |
| R7-a | duplicate CNIC refused, original unchanged | `tests/01-families.test.ts` |
| R8-a/b/c/d | eligibility boundaries 8000/12000 | `tests/01-families.test.ts` |
| R9-a | maskCnic hides middle | `tests/01-families.test.ts` |
| R10-a | invalid input saves nothing | `tests/01-families.test.ts` |
| Edge | two desks isolated; getData/restore works | `tests/01-families.test.ts` |
| R11-a | stock starts at 0 for all items | `tests/02-stock.test.ts` |
| R12-a/b/c | add stock valid/invalid qty/invalid item; no mutation on fail | `tests/02-stock.test.ts` |
| R13-a/b | small/large package by member boundary | `tests/02-stock.test.ts` |
| R14-a/b | low-stock threshold (D3) | `tests/02-stock.test.ts` |
| R15-a/b | never below 0; insufficient distribute leaves unchanged | `tests/02-stock.test.ts` or `03-distribution` |
| R16-a/b/c | only eligible gets ration | `tests/03-distribution.test.ts` |
| R17-a | unregistered CNIC refused | `tests/03-distribution.test.ts` |
| R18-a/b | once per month / next month allowed | `tests/03-distribution.test.ts` |
| R19-a/b | insufficient stock atomic; exact stock success | `tests/03-distribution.test.ts` |
| R20-a | stock reduced by package | `tests/03-distribution.test.ts` |
| R21-a/b | slip returned + unique; counter persists after restore | `tests/03-distribution.test.ts` |
| Edge | invalid date refused; no state change | `tests/03-distribution.test.ts` |
| R22-a | families served count | `tests/04-report.test.ts` |
| R23-a | byArea includes all areas with zeros | `tests/04-report.test.ts` |
| R24-a | stockUsed includes all items with zeros | `tests/04-report.test.ts` |
| R25-a/b | notServed eligible only, registration order | `tests/04-report.test.ts` |
| R26-a/b | CSV content has required sections; masked CNICs | `tests/04-report.test.ts` (data) + manual/UI check |

## 8. Risks and prevention

- **CNIC leak:** use `maskCnic` everywhere in UI/CSV; test `maskCnic`; never show `family.cnic` directly.
- **Partial mutation:** check-then-apply for register/addStock/distribute; test failed action leaves state unchanged.
- **Boundary bugs:** explicit tests for 8000/12000 and 4/5 members.
- **Date/month bugs:** strict `YYYY-MM-DD`/`YYYY-MM` validation; test same-month and next-month.
- **Shared state:** no module-level mutable desk state; test two desks isolated.
- **Restore bugs:** test `getData()` + `createRationDesk(saved)` round trip including nextSlip.
- **Corrupt localStorage:** UI try/catch parse; fallback to fresh desk.
- **Contract drift:** keep export names/signatures unchanged.
- **CSV format/privacy:** generate simple CSV escaping; use masked CNIC values.

## 9. Definition of done (project)
- All R1-R26 acceptance criteria have passing tests.
- Edge-case tests for atomicity, boundaries, date/month, isolation, and restore pass.
- `npm test` passes.
- `npm run build` passes.
- Manual browser smoke test passes: register, duplicate, invalid inputs, add stock, low stock, distribute success/refusal, month boundary, report, CSV, refresh/restore.
- CNIC is never shown in full anywhere in the UI/CSV.
- `spec.md`, `plan.md`, `tasks.md` match delivered behavior.