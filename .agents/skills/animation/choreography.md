# Choreography

For two or more elements moving together: a panel and its contents, a staggered list, a view swap, a success sequence.

## Fewer parts, in parallel

Cut what doesn't need to move, and run what's left together. Sequence only when the order means something. A good sequence reads as a wave; a bad one reads as a queue.

## Rules

- **One entrance per container.** Animate the panel or its children, not both.
- **No stagger on frequent UI:** menus, dropdowns, command palettes, tab content.
- **No uniform stagger.** Equal gaps are the group version of linear easing. Shrink the gaps: 0 / 50 / 90 / 120ms.
- **Budget:** 30–80ms per item, about 300ms in total. In long lists, stagger only the first ~5 items; the rest arrive with the fifth. Marketing heroes may use 100–150ms steps. A stagger never blocks interaction.

## Roles and relationships

Give every element a role:

- **Lead:** moves first and furthest; there is one. Two leads mean a hierarchy problem.
- **Support:** smaller movement in the lead's direction.
- **Decoration:** fades only.
- **Static:** doesn't move, on purpose.

Each pair is related in one of four ways: **together** (the default), **overlap** (a stagger), **sequence** (one waits for the other, with a slight overlap at the handoff), or **carry** (animate the parent of something you can't animate, such as a container moving items into a bin).

- A leaving element leaves the layout at once; its neighbours close the gap while it fades, not after.
- Secondary motion is tied to a moment of the lead (its start, impact or settle), not to a guessed delay. Accents land in the last ~20% of the lead's motion, the most important first, others ~40ms behind. A repeated action skips the buildup.
- Duration grows with distance: `clamp(150ms, distance / 500, 270ms)` for height changes. With only a few states, hardcode a duration per transition instead.
- Direction carries meaning: going forward, content moves left; going back, right.
- Exits happen together, not as a reversed stagger, and leave the way they entered.

## Interruption

- Re-trigger the sequence mid-flight and check the result.
- Stop running animations before starting new ones; never stack them.
- On rapid switching, check that two versions of the same view aren't mounted at once, and that keys are stable.

## Attention loops

A loop that draws attention (a nudge, a shimmer on a call to action) first runs after ~2.5s, repeats about every 6s, and stops while the user interacts. With reduced motion it doesn't loop.

## Reduced motion

The group appears together, with no delays. If the sequence is itself the explanation, jump between its key frames instead of animating.

## Report

A timeline table, then what doesn't move and why:

| Element | Role | Starts | Duration | Curve or spring |
| --- | --- | --- | --- | --- |
| Panel | Lead | 0ms | 240ms | ease-out |
| Rows 1–5 | Support | 40 / 80 / 110 / 130 / 140ms | 200ms | ease-out |
| Close button | Static | — | — | — |

## On the web

- Motion `AnimatePresence`: `mode="popLayout"` when a view swaps in place and the rest should reflow at once; `mode="wait"` for two rich states in a container that resizes in both axes. Pass direction through `custom` on both `AnimatePresence` and the child.
- `stagger(0.06, { ease: "easeOut" })` for non-uniform gaps.
- A CSS stagger through a `--delay` variable needs `animation-fill-mode: both`, or items flash before their delay.
- Guard `useAnimate` sequences: stop the previous one before playing, and `await Promise.all` before chaining.
