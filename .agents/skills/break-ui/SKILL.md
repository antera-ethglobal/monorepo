---
name: break-ui
description: "Stress-test a UI component or screen with realistic worst-case data (long names, unbreakable emails, one-letter names, missing fields, counts of 0, 1 and 1,284, empty and huge lists, translated labels, RTL), show it behind a dev-only Demo / Worst case switch, and report what broke with a fix for each. Use when the user asks to break, stress-test or find edge cases in UI, or asks how a component holds up with real data."
---

# Break UI

Demo data is picked, usually without anyone noticing, so the design looks good: names that fit on one line, every optional field filled, twelve members. Real data was never picked. This skill undoes that choice field by field, puts the worst case next to the demo behind a switch, and reports what broke. It does not redesign the component or judge its taste.

The component isn't badly built; it was built against kind data. Report in that spirit.

How to wire the switch, what to check and the usual causes are in [web.md](web.md); read it before step 3.

## Two ways to get it wrong

- **Nonsense data.** `aaaaaaaa…` or a 5,000-character name proves nothing, and the user rightly answers "that never happens". Every value is something a real user could produce, or the actual limit the backend accepts.
- **Only trying long text.** Long names are the obvious break. The ones that ship are the empty list, "1 members", the missing avatar, the two-letter name, the translated badge.

## Rules

- **Plausible or schema-backed.** Take limits from the validation schema, the database column, the API types or the input's max length. No limit found is a finding of its own; then test something long but believable.
- **Change the data, not the component.** The worst case enters where the demo data does: the fixture, mock, props, preview data or API stub. Editing layout code to cause a break tests the edit, not the component.
- **Spread the failures.** One worst-case dataset hits every case that applies, mixed across rows as real data is: row 1 has the long name, row 2 the long email, row 3 the one-letter name. The first rows matter most because they are on screen. A value that crashes the whole view goes in its own state, so it doesn't hide the other breaks.
- **The switch is dev-only.** It never ships.
- **Report before fixing.** Some breaks are design decisions (truncate or wrap? show "—" or hide the line?). Those belong to the user.

## 1. Map the surface

List every value the component renders, with its source, type, limit and whether it is optional:

| Field | Source | Type | Limit | Optional |
| --- | --- | --- | --- | --- |
| `name` | `member.name` | string | 255 (`schema.ts:14`) | no |
| `role` | `member.title` | string | none found | yes |
| `count` | `workspace.memberCount` | int | — | no |

Include what people forget: counts in headers, relative times, badge and status text, labels that come from data, tooltips, images, and the length of the list itself. Note where the frontend and backend disagree: a 50-character input saving to a 255-character column means longer values arrive one day through an import or the API.

## 2. Build the worst case

Pick values per field from [catalog.md](catalog.md); read it now. Put the worst-case fixture next to the demo data, shaped exactly like it.

Some cases are not one dataset. Cover them as extra fixtures:

- **Empty:** zero items, no results.
- **One:** a single item, every count at exactly 1.
- **Huge:** the realistic upper bound, 1,000+ rows if the list is unpaginated. That is a performance break as well as a visual one.

## 3. Wire the switch

A small, plain control with the states **Demo / Worst case / Empty / One / Huge**, placed out of the component's way. It is not part of the design under test, so keep it neutral. Switching is instant. The choice survives a reload or rebuild where the platform allows. [web.md](web.md) says how to wire it.

## 4. Break it

Look at every state:

- at the component's real container size (a sidebar list is not a full-screen list), at the smallest screen the product supports, and at the largest;
- with the largest text size the platform offers, because text grows and fixed boxes don't;
- in dark mode and right-to-left if the product supports them;
- on touch, where hover-only actions can't be reached.

[web.md](web.md) adds what to check there and the usual causes. Take screenshots when a tool for it is available. Without one, reason from the layout code and say which findings were seen and which inferred.

Breaks that are easy to miss on any platform:

- **Wrong initials** (`CI` for "Christopher … Montgomery III", `�` for "🦊 Fox"): code that takes the first character of each space-separated word. Split by grapheme, skip suffixes (Jr, III), fall back to an icon. A one-word or empty name must not crash it.
- **"1 members", "0 member":** hardcoded plural. Use the platform's plural rules.
- **`1284`, `NaN`, `0.30000000000000004`:** raw numbers. Format with the user's locale and guard null.
- **Numbers jitter as they update:** proportional figures; use tabular (monospaced) digits.
- **Text from data rendered as markup:** escape it, or set it as plain text.
- **Orphaned "—" where an optional field was:** omit the line, or reserve its height on purpose.
- **Fixed-size item squished, trailing action pushed off:** the middle content took all the space; fixed-size items must not shrink.
- **Avatar adrift beside a three-line name:** rows center-aligned once text can wrap; top-align them.

### Truncate, wrap or clamp

Decide per field:

- **Wrap** what identifies something: names, titles.
- **Truncate at the end** secondary text whose start carries the meaning: role, description, message preview. Always offer the full value somewhere (tooltip, detail view).
- **Truncate in the middle** what differs at the end: file names (`Q3-report…v12-final.pdf`), emails sharing a long domain, paths, hashes.
- **Clamp** card previews to two or three lines so card heights stay even (`line-clamp-2`).
- **Never truncate** numbers, amounts, dates or anything the user compares.

## 5. Report, then stop

Leave the switch running and report in three parts.

**What broke**, worst first, each with the `file:line` to fix:

| # | Severity | Field | Value | What happens | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | Broken | `email` | `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | Pushes the ••• menu off the row at 400px | `min-width: 0` on the text column, `flex-shrink: 0` on the menu |
| 2 | Ugly | `count` | 1 | "1 members" | Plural rules |
| 3 | Fragile | `name` | — | No max length in schema or form | Matching limit in both |

Severity: **Broken** (content unreadable, action unreachable, wrong data, crash), **Ugly** (readable but visibly wrong), **Fragile** (fine now, one realistic step from breaking).

**Decisions for you:** breaks with more than one right answer, one line each with a recommendation and why.

**What held up:** the worst cases the component already handles, so the user knows what not to touch.

Close with where the switch is (URL, file or screen) and its states.

## 6. Fix on request

Apply the fixes the user picks, with the project's own conventions and tokens. Then flip through every state again, Demo included, since a fix for the worst case must not break the demo. Keep the worst-case fixture unless told otherwise: it is the regression check for the next change to this component.
