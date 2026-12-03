# Break UI on the web

## The switch

- **With a dev server:** a `?data=worst` URL parameter read where the fixture is chosen, or a dev-only route that renders the component with each fixture. A segmented control fixed at the bottom of the viewport sets the parameter.
- **No project:** one self-contained HTML file with the component and all datasets inline.

## What to check

Check at 320px and at 200% browser zoom, and with `dir="rtl"` on a wrapper. The usual causes:

- **Text overflows its flex or grid cell:** the cell has `min-width: auto`. Give it `min-width: 0` (`minmax(0, 1fr)` in grid).
- **Email or URL runs past the edge:** no break points. Use `overflow-wrap: anywhere`, not `word-break: break-all`.
- **Avatar squished into an oval, ••• menu pushed off:** `flex-shrink: 0` on fixed-size items.
- **Initials, plurals, numbers, times:** `Intl.Segmenter`, `Intl.PluralRules`, `Intl.NumberFormat`, `Intl.RelativeTimeFormat`; `font-variant-numeric: tabular-nums`.
- **Diacritics clipped (Vietnamese, Thai):** tight `line-height` with `overflow: hidden`.
- **Markup in data:** `innerHTML` or `dangerouslySetInnerHTML` with user text; use `textContent` or the framework's escaping.
- **Image stretched or layout shifting:** `object-fit: cover`, `aspect-ratio`, and an `onerror` fallback.
