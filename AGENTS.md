# AGENTS.md: rules for AI in this project

<!-- HOW TO FILL THIS FILE
Write short, clear rules. AI reads this file before every task.
Replace every "Write here" line. Look at the assignment, Part 6, for examples.
Write rules about HOW to work. Do not write features here: features go in specs. -->

## 1. About the project
<!-- 2 or 3 lines: what is this app, and who uses it? -->
- Ration Desk is a simple web app for a welfare desk in Karachi that gives free monthly ration to families in need.
- Desk volunteers use it to register families, manage stock, and record ration distribution. A supervisor reviews borderline (review) cases.
- The goal is to prevent duplicate/invalid records, avoid stock mistakes, protect CNIC privacy, and produce a clear monthly report.

## 2. Tech and folders
<!-- Which tools? Which folder holds what? -->
- Next.js (App Router) with TypeScript. Tests with Vitest.
- `app/`: pages and UI only (forms, lists, buttons, messages). UI calls `lib/` functions and displays results; no business-rule decisions in UI.
- `lib/`: business rules and pure logic only. `lib/ration-desk.ts` is the contract; keep rule logic here (no React, no localStorage, no database, no DOM).
- `tests/`: Vitest tests. Name tests with acceptance-criterion IDs (for example `R1-a`).
- `specs/`: feature folders with `spec.md` (what/why), `plan.md` (how), and `tasks.md` (small steps). Root `spec.md`/`plan.md`/`tasks.md` are the project-level docs.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
<!-- The order AI must follow. Example: read the spec first, one task at a time, stop after each task. -->
- Before coding, read `CLIENT-BRIEF.md`, `spec.md`, `plan.md`, and `tasks.md` (and feature `specs/<feature>/` files if present).
- Work in order: follow the tasks list one task at a time. Do not jump ahead or bundle unrelated tasks.
- Write or update the test for the task's acceptance criterion before implementing the code (red -> green).
- After each task, run the relevant tests/checks, report what changed, then stop and wait for review.
- If a requirement is unclear, follow the default decision in `spec.md` and note the question. Do not guess in code silently.

## 5. Code rules
<!-- Example: keep business rules in lib/ only. Small functions. Simple names. -->
- Keep all business rules in `lib/` (especially `lib/ration-desk.ts`). UI reads results; it does not decide eligibility, stock, package size, or distribution rules.
- Use small, clear functions and the existing types/constants (`AREAS`, `ITEMS`, `Result`, etc.). Prefer simple names over clever abstractions.
- Validate input strictly and return `{ ok: false, error: "clear message" }` for bad input or refused actions; never throw for expected validation failures.
- Make state-changing actions atomic: if add/distribute/register fails, save/change nothing (no partial stock deduction, no partial record).
- Do not use module-level mutable state for desk data; each `createRationDesk()` must have isolated state.
- Do not add new libraries/packages without asking. Do not rename or change the contract in section 10.

## 6. Testing rules
<!-- Example: every rule in the spec has a test. Never delete or skip a test to make it pass. -->
- Every acceptance criterion in the spec must have a matching Vitest test named with its ID (e.g., `R2-a`, `R18-b`).
- Tests should call the contract functions in `lib/ration-desk.ts` (and `maskCnic`) directly; use made-up data only.
- Never delete, skip, or weaken a test to make it pass. Fix the code or update the spec only when the brief/rule changes.
- Cover edge cases: bad formats, duplicates, boundary values (8000/12000, 4/5 members), invalid dates/months, insufficient stock, month boundaries, missing CNIC, and atomic-failure (state unchanged).

## 7. Git rules
<!-- Example: one branch per feature. Never push straight to main. Commit message style. -->
- Never commit directly to `main`. Create a branch per feature/change (e.g., `feat/01-families`, `fix/stock-validation`).
- Make small commits after each completed task. Commit messages: `type(scope): short summary` (e.g., `feat(families): validate cnic format`).
- Do not commit secrets or real personal data. Review `git status` before committing.

## 8. Safety and data
<!-- Example: made-up data only. Never show a full CNIC. Ask before installing a package or deleting a file. -->
- Use made-up names, CNICs, and phone numbers only. Never add real people's details.
- Never show a full CNIC on screen, in UI messages, or in CSV previews/exports shown by the app; display masked CNICs using `maskCnic` (e.g., `42101-*******-1`).
- Do not store secrets in code. Use `.env` only if needed and never commit it.
- Handle missing/corrupt saved localStorage data safely (fallback to a fresh desk); do not crash the app.
- Ask before installing packages, deleting files, or making destructive/risky changes. Do not overwrite unrelated user work.

## 9. A task is done when
<!-- Your checklist. Example: tests pass, build passes, tasks.md ticked. -->
- The task's acceptance criterion is implemented and covered by a named test.
- `npm test` passes. `npm run build` passes for UI/integration changes.
- The relevant `tasks.md` / `specs/<feature>/tasks.md` item is ticked with a short note if needed.
- No contract names/inputs/outputs were changed (unless the change card explicitly requires it and section 10 is updated).
- For UI tasks: the flow works by hand and shows clear errors; CNICs remain masked; failed actions do not corrupt saved data.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
