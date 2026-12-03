---
name: variants
description: "Build several genuinely different design variants of one UI piece (a toast, a pricing card, an empty state) shown in the running app (behind a dev-only switcher, or as screenshots of each), so the user can compare them and pick one to integrate. Use only when the user asks for variants, options, alternatives or directions for a piece of UI, or says they don't know how it should look and want to see a few; not for building a single requested component."
---

# Variants

Takes one piece of UI the user describes, builds several genuinely different versions of it, and shows them so the user can compare and choose: behind a switcher they flip through live, or, where web.md says so, as screenshots of each. The whole value is divergence: three tints of one idea teach the user nothing. Each variant is a direction that could ship on its own.

This costs several components' worth of work. When the user asked for one thing, build that one thing instead.

Where the surface lives, how the user flips through it and how to check it are in [web.md](web.md); read it before step 4.

## Rules

- **Production stays untouched.** Everything lives in a prototype surface that runs only in development and that nothing in production imports. Integration happens only for the variant the user picks.
- **Don't commit the prototype surface.** It is deleted once a variant is picked.
- **Each variant differs on a named axis:** layout, density, personality, motion, interaction model. Two variants that differ only in color or copy are one variant; replace one with a real alternative. Sharing the project's tokens is not sameness: every variant should look like it belongs in this product.
- **Every variant fully works.** Real interactions, real motion, product-shaped content with plausible names and numbers. No lorem ipsum, no dead buttons, no "imagine this part".
- **Every variant meets the project's quality bar.** Divergence is no excuse for sloppy execution; a sloppy variant loses on execution and says nothing about its direction.

## 1. Scope

One piece per run. If the request spans several ("the dashboard"), pick the piece where the choice matters most, say which and why, and offer the rest as later runs. Restate the brief in one sentence: what it is, where it lives, what it must do. If that sentence can't be written because the request is unclear, ask before building.

## 2. Recon

Find the stack, the styling system and the tokens (colors, radii, spacing, type, easing), and use them so every variant looks native. Read the product's personality: a playful consumer app allows a bolder variant than a dense daily-use tool. Note where the piece renders and next to what.

## 3. Choose directions

Three variants by default, up to five when the user asks or the space is wide; more dilutes the comparison. Before writing code, list them with a name and an axis each. Names describe the direction ("Quiet", "Editorial", "Playful", "Dense"), never "Option A". Show the list in one line and go on building without waiting.

## 4. Build the surface

Show one variant at a time, full size, in its real context: a toast needs a page behind it, a card needs its siblings, a button needs its form. Side-by-side thumbnails distort spacing and scale.

The switcher is chrome, not a contestant: small, plain, neutral, the same in every project, never styled after the product. Its behavior:

- a key or a tap switches variants; web.md says which;
- switching is instant and re-mounts the variant, so entrance animations run again; the current one can be replayed when any variant has motion;
- the choice survives a reload, relaunch or rebuild where the platform allows;
- it moves to the top when a variant occupies the bottom of the screen (a toast stack, a sheet, a dock).

## 5. Check and hand off

Run it and flip through every variant yourself: each renders, each interaction responds, the log shows no errors or runtime warnings. Then present the set and stop; the choice is the user's.

| # | Variant | Axis | When it's the right choice | Its cost |
| --- | --- | --- | --- | --- |
| 1 | Quiet | Minimal motion, borders over shadows | The product is a daily-use tool | Least memorable |
| 2 | Editorial | Large type, generous whitespace | The moment deserves weight | Eats vertical space |

Where screenshots can be taken and the client shows images, put a screenshot of each variant with the table, so the user can rule some out before opening anything. Close with where the surface runs and how to switch.

Sell each variant honestly: one line on when it wins, one on what it costs. Don't pick a favorite in the table; if asked, answer from the product's personality and how often the piece is used, not taste alone. If two variants converged while being built, cut one and say so.

## 6. Next round or integrate

- **Another round:** keep the surface and build a new set that diverges around the direction the user leaned toward.
- **A combination** ("A's layout with B's motion"): add it to the same switcher as a new variant, and let the user confirm it there.
- **A pick:** integrate that variant where it belongs, in the project's own file layout, components and tokens. Replace the prototype's shortcuts: fake data becomes the real data source, hardcoded values become tokens, copied helpers become the project's own. Then delete the prototype surface, check that nothing imports from it, and run the project's checks. In the final message, say which variant was picked and, in one line, why.
