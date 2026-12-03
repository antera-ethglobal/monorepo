# Variants on the web

## The surface

- A route such as `/prototypes/<slug>`, one file per variant plus a small harness. Make sure the route cannot ship: gate it to development, or put it where the production build doesn't pick it up. In frameworks with file-based routing, a file under the pages or app directory ships by default.

## The switcher

- Number keys `1`–`N` and `←`/`→` switch variants, ignored while typing in a field or with a modifier held. `R` replays the current one when any variant has motion.
- The choice lives in the URL (`?v=2`), so it survives a reload.
