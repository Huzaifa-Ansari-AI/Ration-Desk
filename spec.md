# Spec: Ration Desk (Complete Project)

- Project: Ration Desk
- Status: Done (shipped)
- Source of truth: `CLIENT-BRIEF.md` (R1-R26)

> This spec says WHAT and WHY. It does not include code, file names, libraries, or implementation details.

## 1. Goal
Ration Desk is a simple web app for a welfare desk in Karachi that distributes free monthly ration to families in need. Volunteers need a reliable way to register families, manage stock, and record distribution so families are served fairly and records stay accurate. A supervisor needs to know when a family is in "review" status so ration is not given until the case is checked.

## 2. Users
- **Volunteer (desk staff):** registers families, adds stock, gives ration, and views/downloads the monthly report.
- **Supervisor:** reviews borderline cases. In v1, the app marks these families as `review` and refuses ration until their status is no longer review.

## 3. User stories
- As a volunteer, I want to register a family with correct details, so that only valid families are in the system.
- As a volunteer, I want the system to calculate eligibility from income per person, so that support is given fairly.
- As a volunteer, I want CNICs to be shown in a masked form, so that family privacy is protected.
- As a volunteer, I want to add and see stock for ration items, so that I know what is available before distribution.
- As a volunteer, I want the system to block invalid or duplicate distributions, so that ration is not given twice and stock is not corrupted.
- As a volunteer, I want each successful distribution to get a slip number, so that the handover is traceable.
- As a volunteer/supervisor, I want a monthly report, so that we know who was served, what was used, and which eligible families were missed.

## 4. Scope (build in this order)
1. **Feature 1: Families** (R1-R10)
2. **Feature 2: Stock** (R11-R15)
3. **Feature 3: Distribution day** (R16-R21)
4. **Feature 4: Monthly report** (R22-R26)

## 5. Rules

### Feature 1: Families
- **R1:** Every family must have the name of the head of the family.
- **R2:** CNIC must be in the format `42101-1234567-1` (5 digits, dash, 7 digits, dash, 1 digit).
- **R3:** Phone must be 11 digits and start with `03` (example: `03001234567`).
- **R4:** Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.
- **R5:** Family members must be a whole number from 1 to 20.
- **R6:** Monthly income of the whole family must be a whole number of rupees.
- **R7:** The same CNIC cannot be registered twice.
- **R8:** Eligibility is based on income per person (total monthly income divided by number of members):
  - Up to Rs 8,000 per person: **eligible**
  - More than Rs 8,000 and up to Rs 12,000 per person: **review** (supervisor must check; no ration yet)
  - More than Rs 12,000 per person: **not eligible**
- **R9:** Never show the full CNIC on screen. Show it masked like `42101-*******-1`.
- **R10:** If any input is wrong, save nothing and show a clear message.

### Feature 2: Stock
- **R11:** The desk keeps 5 items: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg). Stock for each item starts at 0.
- **R12:** Volunteers can add stock when it arrives. The quantity added must be a whole number above 0.
- **R13:** Each family gets a package based on family size:

  | Package | Family size | Flour | Rice | Sugar | Oil | Daal |
  |---|---:|---:|---:|---:|---:|---:|
  | Small | 1 to 4 members | 10 | 5 | 2 | 2 | 2 |
  | Large | 5 or more members | 20 | 10 | 4 | 4 | 4 |

- **R14:** Show a warning when an item is running low.
- **R15:** Stock can never go below 0.

### Feature 3: Distribution day
- **R16:** Only eligible families get ration. Review and not-eligible families are refused with a clear message.
- **R17:** A CNIC that is not registered is refused.
- **R18:** A family gets ration only once per month.
- **R19:** The family gets the package for its size. If any item is not enough, refuse the distribution and change nothing.
- **R20:** Giving ration reduces the stock.
- **R21:** Every ration gets a slip number.

### Feature 4: Monthly report
- **R22:** How many families got ration in a month.
- **R23:** How many families got ration in each area (show every area, even 0).
- **R24:** How much of each item was used in that month.
- **R25:** Which eligible families did not get ration in that month.
- **R26:** Download the report as a CSV file.

## 6. Project decisions (to remove ambiguity)
These decisions make the brief testable and prevent implementation bugs. If the client gives a different answer, update this spec first.

- **D1 (R6 income):** Monthly income is a whole number >= 0 (rupees). `0` is allowed.
- **D2 (R8 boundaries):** Income per person = `income / members`. Use exact boundary comparisons:
  - `<= 8000` => eligible
  - `> 8000 and <= 12000` => review
  - `> 12000` => not eligible
- **D3 (R14 low stock):** An item is "running low" when its stock is below the Large package amount for that item:
  - flour < 20, rice < 10, sugar < 4, oil < 4, daal < 4.
  This warns before a Large family cannot be served.
- **D4 (R18 month):** Month is taken from the distribution date. Date format is `YYYY-MM-DD`; month format is `YYYY-MM`.
- **D5 (R21 slip):** Slip numbers are unique, readable, and never contain a full CNIC. Default format: `SLIP-0001`, `SLIP-0002`, etc. The slip counter is stored in desk data so it remains unique after reload/restore.
- **D6 (R25 not served):** "Eligible families not served in that month" means families with status `eligible` who have no successful distribution in that month. The list is in registration order. CNICs are masked when shown on screen.
- **D7 (R26 CSV):** CSV contains the report month and sections for summary (families served), by-area counts (all areas), stock used (all items), and not-served CNICs. CSV uses masked CNICs.
- **D8 (validation):** Leading/trailing spaces in name may be trimmed for validation; a name that is empty after trimming is invalid. CNIC and phone must match the required format exactly.
- **D9 (errors):** Error messages must be clear and specific (field + expected format/rule). Refused actions save/change nothing.

## 7. Acceptance criteria

### Feature 1: Families
- **R1-a:** Given the head-of-family name is empty or only spaces, when the volunteer registers the family, then it is refused with a clear message and nothing is saved.
- **R1-b:** Given a valid name and all other fields valid, when the volunteer registers the family, then the family is saved.
- **R2-a:** Given CNIC `42101-1234567-1` and other fields valid, when registering, then the CNIC is accepted.
- **R2-b:** Given CNIC `4210112345671` (missing dashes) or any other wrong format, when registering, then it is refused with a clear message and nothing is saved.
- **R3-a:** Given phone `03001234567` and other fields valid, when registering, then the phone is accepted.
- **R3-b:** Given phone `0321123456` (too short), `12345678901` (does not start with 03), or a non-digit value, when registering, then it is refused with a clear message and nothing is saved.
- **R4-a:** Given area `Korangi` and other fields valid, when registering, then it is accepted.
- **R4-b:** Given an area not in the allowed list (e.g., `Saddar`) or empty, when registering, then it is refused with a clear message and nothing is saved.
- **R5-a:** Given members `1` or `20` (and other fields valid), when registering, then it is accepted.
- **R5-b:** Given members `0`, `21`, `3.5`, or a non-number, when registering, then it is refused with a clear message and nothing is saved.
- **R6-a:** Given monthly income `0` or `50000` (whole number) and other fields valid, when registering, then it is accepted.
- **R6-b:** Given income `-1`, `1500.5`, or a non-number, when registering, then it is refused with a clear message and nothing is saved.
- **R7-a:** Given a family with CNIC `42101-1234567-1` is already registered, when registering another family with the same CNIC, then it is refused with a clear message and the original record remains unchanged.
- **R8-a:** Given income `32000` and members `4` (Rs 8,000 per person), when registering, then status is `eligible`.
- **R8-b:** Given income `32001` and members `4` (Rs 8,000.25 per person), when registering, then status is `review`.
- **R8-c:** Given income `48000` and members `4` (Rs 12,000 per person), when registering, then status is `review`.
- **R8-d:** Given income `48001` and members `4` (Rs 12,000.25 per person), when registering, then status is `not_eligible`.
- **R9-a:** Given CNIC `42101-1234567-1`, when displayed on screen, then it appears as `42101-*******-1` and the full CNIC is not shown.
- **R10-a:** Given any invalid field, when registration is attempted, then no family is saved and a clear, specific error message is shown.

### Feature 2: Stock
- **R11-a:** Given a new desk with no stock added, when checking stock, then flour, rice, sugar, oil, and daal are all `0`.
- **R12-a:** Given stock of flour is `0`, when volunteer adds `10` flour, then flour stock becomes `10`.
- **R12-b:** Given a quantity of `0`, `-5`, `2.5`, or a non-number, when adding stock, then it is refused with a clear message and stock does not change.
- **R12-c:** Given an unknown item name, when adding stock, then it is refused with a clear message and stock does not change.
- **R13-a:** Given a family with 4 members, when their package is determined, then it is Small: flour 10, rice 5, sugar 2, oil 2, daal 2.
- **R13-b:** Given a family with 5 members, when their package is determined, then it is Large: flour 20, rice 10, sugar 4, oil 4, daal 4.
- **R14-a:** Given an item's stock is below its Large package amount, when checking low stock, then that item is listed as running low.
- **R14-b:** Given an item's stock is at or above its Large package amount, when checking low stock, then that item is not listed as running low.
- **R15-a:** Given a distribution cannot be completed because an item is insufficient, when distribution is attempted, then stock remains unchanged and no value goes below 0.
- **R15-b:** Given a valid distribution completes, when checking stock after, then each item is reduced by exactly the package amount and no item becomes negative.

### Feature 3: Distribution day
- **R16-a:** Given a registered eligible family and enough stock, when distributing ration for a valid date, then distribution succeeds.
- **R16-b:** Given a registered family with status `review`, when distributing ration, then it is refused with a clear message and nothing changes.
- **R16-c:** Given a registered family with status `not_eligible`, when distributing ration, then it is refused with a clear message and nothing changes.
- **R17-a:** Given a CNIC that is not registered, when distributing ration, then it is refused with a clear message and nothing changes.
- **R18-a:** Given a family already received ration in `2026-12`, when distributing again with a date in `2026-12`, then it is refused with a clear message and nothing changes.
- **R18-b:** Given a family received ration in `2026-11`, when distributing in `2026-12` (and other rules pass), then distribution is allowed.
- **R19-a:** Given a Large-family package is needed but flour stock is only `19`, when distributing, then it is refused with a clear message and stock/distribution records remain unchanged.
- **R19-b:** Given stock exactly equals the needed package, when distributing, then distribution succeeds and stock becomes the expected remaining amounts.
- **R20-a:** Given a Small-family distribution succeeds, when checking stock after, then flour/rice/sugar/oil/daal are reduced by 10/5/2/2/2 respectively.
- **R21-a:** Given a successful distribution, when it completes, then a slip number is returned.
- **R21-b:** Given two successful distributions, when comparing slips, then slip numbers are unique.

### Feature 4: Monthly report
- **R22-a:** Given 3 successful distributions in `2026-12`, when requesting the `2026-12` report, then families served is `3`.
- **R23-a:** Given distributions in Korangi and Lyari only, when requesting the monthly report, then Korangi and Lyari show their counts and Naya Nazimabad, Orangi, Malir show `0`.
- **R24-a:** Given distributions used 30 kg flour and 0 oil in the month, when requesting the report, then flour used is `30` and oil used is `0`, and every item is present.
- **R25-a:** Given eligible families A and B are registered (in that order) and only A received ration in `2026-12`, when requesting the report, then not-served includes B's CNIC and not A's.
- **R25-b:** Given a review or not-eligible family did not receive ration, when requesting the report, then they are not listed as eligible not served.
- **R26-a:** Given a monthly report, when the user downloads CSV, then a CSV file is downloaded containing the month, families served, by-area counts, stock used, and not-served list.
- **R26-b:** Given the report is shown or exported, when CNICs appear, then they are masked (no full CNIC).

## 8. Edge cases and expected behavior

### Input/validation
- Name is only spaces: invalid (R1).
- CNIC has missing dashes, extra chars, wrong grouping, or spaces: invalid (R2).
- Phone has wrong length, missing `03` prefix, or non-digits: invalid (R3).
- Area outside the 5 allowed values (including wrong spelling/case like `korangi`): invalid (R4).
- Members is `0`, `21`, decimal, negative, NaN, or non-number: invalid (R5).
- Income is negative, decimal, NaN, or non-number: invalid (R6). Income `0` is valid (D1).
- Any invalid registration field: refuse, save nothing, show clear error (R10).

### Identity/privacy
- Duplicate CNIC registration is refused; original record remains unchanged (R7).
- Full CNIC is never shown on screen (R9). This includes family lists, distribution messages, report not-served list, and any CSV preview. Slip numbers must not contain full CNIC (D5).

### Eligibility boundaries
- `income/members = 8000` => eligible.
- `income/members = 8000.25` => review.
- `income/members = 12000` => review.
- `income/members = 12000.25` => not_eligible.

### Stock/distribution atomicity
- If `addStock` is invalid, stock remains unchanged.
- If `distribute` fails for any reason (not registered, not eligible, already served in month, invalid date, insufficient stock), then stock and distribution records remain unchanged (R15/R19).
- Distribution check must consider all items before deducting any item.

### Date/month
- Valid distribution date: `YYYY-MM-DD` (e.g., `2026-12-14`). Invalid format/date is refused with clear error and no changes.
- Same month means same `YYYY-MM` (e.g., `2026-12-01` and `2026-12-31` are the same month).
- Different month allows distribution again if other rules pass (e.g., `2026-11` then `2026-12`).
- Report month format: `YYYY-MM`. Report for a month with no distributions returns zeros but still includes all areas/items.

### Package boundaries
- 1-4 members => Small package.
- 5-20 members => Large package.
- Boundary: 4 => Small, 5 => Large.

### Report edge cases
- All 5 areas are always present in `byArea`, even when count is 0.
- All 5 items are always present in `stockUsed`, even when 0.
- `notServed` includes only eligible families not served in that month, in registration order.
- Review/not-eligible families are never listed as "eligible not served".
- If no eligible families are pending, `notServed` is empty.

### State/persistence
- Two desk instances do not share data.
- `getData()` captures current state; `createRationDesk(saved)` restores it.
- Restored desk keeps slip uniqueness (next slip counter continues).

## 9. Non-functional requirements
- **Clarity:** Errors are human-readable and specific.
- **Privacy:** Full CNIC never displayed on screen; masked CNIC used in UI/CSV.
- **Integrity:** No partial updates on failed actions.
- **Determinism/Testability:** Core rules are deterministic and covered by tests mapped to R-IDs.
- **Simplicity:** No extra libraries without asking; no real personal data.

## 10. Not included (v1)
- Editing or deleting families
- SMS or WhatsApp messages
- Printing
- Real authentication/roles enforcement (optional level 3)
- Real database persistence (optional level 2)

## 11. Questions for client (only if they want to override defaults)
| Question | Default used in this spec | Client's answer |
|---|---|---|
| R14 low-stock threshold | Below Large package amount per item (D3) | |
| R6 income allows 0? | Yes, whole number >= 0 (D1) | |
| Slip number format | `SLIP-0001` sequential (D5) | |
| CSV shows full or masked CNIC? | Masked CNIC (D7) | |
| Not-served includes which families? | Eligible registered families not served in that month (D6) | |

## 12. Change log
- v1 (2026-12-14): Initial complete spec rewritten from client brief.
- v2 (2026-12-14): Added project decisions, edge cases, atomicity/privacy rules, and clearer acceptance criteria to prevent implementation bugs.