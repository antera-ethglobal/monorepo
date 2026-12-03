# Worst-case values

Values real users produce, by the kind of field. Use the sections that match the fields in the surface table. Use `example.com` or `.test` domains so a fixture never points at a real inbox or site.

## Names

- `Aleksandra Wiśniewska-Kowalczyk`: long, hyphenated, diacritics; the hyphen is a line-break point.
- `Christopher Alexander Montgomery III`: suffix; naive initials give `CI`.
- `Jo`, `J`: the name column looks empty; one-letter initials; a tiny click target if the name is the link.
- `Đặng Thị Ngọc Hân`: stacked diacritics, clipped by a tight `line-height`.
- `王秀英`: no spaces; "first + last word" logic finds one word.
- `نور الهدى عبد الرحمن`: RTL; punctuation and icons land on the wrong side unless the text direction is set per value (`dir="auto"` on the web).
- `María José de la Cruz y Fernández`: lowercase particles break initials and last-name sorting.
- `🦊 Fox`, `👩🏽‍💻 Priya`: taking the first character by code unit returns half a surrogate pair; slicing splits the ZWJ sequence.
- `  Sam   Lee `: extra spaces give empty words and odd gaps.
- missing name, only an email: the UI needs a fallback.

## Emails, URLs, identifiers

No spaces, so the browser has nowhere to wrap.

- `bartholomew.fitzgerald@northwind-industries-holdings.example.com`: pushes siblings off the row.
- `a@b.test`: a layout sized for long emails looks empty.
- `first.last+billing@example.com`: validation that rejects `+`.
- long URLs, UUIDs, camera file names (`IMG_20250914_183022_HDR_edited.HEIC`): end truncation hides the part that differs.

## Labels and copy from data

- `Senior Product Design Engineer, Platform Infrastructure`: wraps to three lines in a secondary slot.
- `Benachrichtigungseinstellungen`: German compound with no spaces; translations run about 30% longer than English.
- twelve tags on one item: needs a `+8` overflow; one tag wider than its container.
- empty string, `   `, `Untitled`: collapsed heading, zero-height row.
- `<script>alert(1)</script>`, `&amp;`, `**bold**`: must render as literal text; on the web, unescaped `innerHTML` runs it.
- a newline in a single-line field; a 2,000-character pasted description.

## Numbers and money

- `0`: zero states, empty bars, division by zero in percentages.
- `1`: plurals.
- `1284`, `1000000`: separators, badge width, compact form (`1M`).
- `12345678.9` as currency, `-42.5`: overflowing totals, negative formatting.
- `142%`, `-3%`: bars and meters past their bounds.
- `null`, `undefined`, `NaN` rendered literally; `1.284` in `de-DE` vs `1,284` in `en-US`.

## Collections

- 0 items, 1 item ("1 of 1", a grid with one lonely card).
- exactly page size, and page size + 1: off-by-one pagination, an empty page 2.
- 1,000+ items unpaginated: scroll performance.
- one item ten times taller than the rest; items with identical names.

## Time

- now ("0 seconds ago"), a future date ("-3 days ago"), `1970-01-01` (a zero timestamp shown as a date).
- `2025-12-31T23:30:00-08:00`: a different day in UTC and in the user's timezone.
- old dates: relative time should switch to an absolute date after about a week. Use the platform's date formatters, not hand-built strings.

## Images

- an avatar URL that 404s, no avatar at all: the initials fallback and its size.
- 4000×200 and 200×4000 images: distortion without aspect-fill scaling (`object-fit: cover` on the web), blown-out card height.
- a dark logo in dark mode; a slow image causing layout shift without a fixed size or aspect ratio.

## States

- loading (skeletons that don't match the final layout), an API error (raw `TypeError` text), partial data in one list.
- every enum value at once (`active`, `invited`, `expired`, `suspended`): badge widths vary.
- no permission (disabled actions), the current user in the list ("You", actions that shouldn't apply to oneself).
