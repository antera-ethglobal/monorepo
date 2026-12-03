# Performance

For motion that stutters, drops frames, or gets worse as content grows.

## Budget

A frame has 16.7ms at 60Hz and 8ms at 120Hz; design for 8. A single layout recalculation can take more than 100ms.

## What it costs to animate

| Tier | Properties | Cost |
| --- | --- | --- |
| Composite | transform, opacity | nearly free |
| Paint | shadow, corner radius, color | repaints every frame |
| Layout | width, height, padding, margin, position | recalculates layout, and pushes neighbours too |

Swap down a tier: size becomes scale, position becomes translate, hiding becomes opacity followed by hidden, a moving shadow becomes a filter or a pre-rendered layer. Clip-path reveals and measured-height accordions are accepted exceptions.

## Diagnose before changing code

1. Which properties animate?
2. Is the main thread busy while it plays (data loading, rendering, navigation)?
3. Does something re-render every frame?
4. Does it get worse with more content?
5. Blur, or a large element marked for compositing?

Name the cause before editing. Never conclude "it's fine" from a fast machine; record on a mid-range phone.

Report each finding as: **Cause**, **Before**, **After**, **Verified** (by reading code, or on a device).

## On the web

- **Where it runs.** CSS transitions, CSS animations and the Web Animations API can run off the main thread; JavaScript and `requestAnimationFrame` always run on it. Use CSS for predetermined motion and for anything that plays while the page is busy, JavaScript for dynamic or gesture-driven motion. A tab indicator built with Motion's `layoutId` stuttered during route changes and was fixed by moving it to CSS. Correctness still wins over acceleration.
- **Motion.** Before 14.2 the `x`/`y`/`scale` shorthands run on the main thread; use a `transform` string or upgrade. `layout`, `layoutId`, `onUpdate` and values driven by motion values always run on the main thread.
- **React.** No `setState` per frame; write to a ref's style or a motion value.
- **Inherited CSS variables.** Updating a variable on a parent every frame (`--swipe-amount`) recalculates every child; Vaul lagged past about 20 items for this reason. Suspect it whenever jank grows with content.
- **Blur** under 20px when animated, especially in Safari.
- **`will-change`** only as a last resort, after seeing dropped frames or a 1px shift, and only on the element that animates, never on `*` or large containers.
- No `transition: all`.

| Symptom | Usual cause | Fix |
| --- | --- | --- |
| Stutters only during loading or navigation | JS animation on a busy main thread | Move it to CSS or WAAPI |
| Worse with more items | Inherited CSS variable or per-item layout | Set values on each element; animate transform |
| Page reflows while a sidebar opens | Animating width or margin | Translate the sidebar, overlay the content |
| Text shifts 1px at the end | Layer promotion change | `will-change: transform` on that element |
| Jank on Safari only | Large or strong blur | Smaller blur or a static blurred layer |
