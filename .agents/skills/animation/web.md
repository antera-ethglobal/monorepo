# Animation on the web

Values and traps for web projects. The rules in SKILL.md come first; this file supplies the numbers.

**Cheapest tool first:** CSS transition → `@starting-style` for enter states → CSS animation → Web Animations API → the Motion library. Don't install a library for a fade. Where a good component exists (Vaul for drawers), use it rather than rebuild its edge cases.

**Easing.**

| Motion | Curve |
| --- | --- |
| Entering or leaving the screen | ease-out |
| Moving or morphing on screen | ease-in-out |
| Hover, color | ease |
| Constant (marquee, progress) | linear |

Never ease-in on UI: it delays the moment the user is watching, and the same 200ms feels slower. Built-in curves are weak; use strong ones:

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
```

Use the project's motion tokens when it has them instead of starting a second system, and merge near-identical hand-typed curves.

**Duration.** Press 100–160ms (default ~120ms), tooltip 125–200ms, dropdown 150–250ms, modal and drawer 200–500ms. UI motion stays under 300ms; modals, drawers, sheets and toasts are the exceptions. A toast takes 350–400ms ease-out. Exits run about 20% shorter than entrances. After the first tooltip opens, its neighbours open with no delay and no animation.

**Starting values.** Enter from `scale(0.95–0.97)` with `opacity: 0`. Press to `scale(0.97)`. Popovers set `transform-origin` to the trigger (Base UI exposes `var(--transform-origin)`).

**Springs** for anything dragged, flung or released; duration and curve for presses and plain enter/exit. Default `bounce: 0`; 0.1–0.3 only when released with momentum. Small elements need a bit more bounce to read the same; a spring that looks odd usually needs more damping.

**Interruption.** CSS transitions and springs retarget from the current value; keyframe animations restart from zero, so nothing triggered rapidly uses keyframes.

**Reduced motion and hover.** Honor `prefers-reduced-motion`. Gate hover effects behind `@media (hover: hover) and (pointer: fine)`, since touch fires false hovers.

**Traps.**

- No `transition: all`; list the properties.
- In Motion before 14.2, the `x`/`y`/`scale` shorthands run on the main thread and stutter under load; use a `transform` string or upgrade.
- Don't animate through React state per frame; write to a ref's style or a motion value.
- Keep animated blur under 20px. When a crossfade double-exposes, `filter: blur(2px)` during the swap hides it.

| Never ship | Instead |
| --- | --- |
| `scale(0)` entrance | `scale(0.95)` + opacity |
| ease-in on UI | ease-out |
| keyframes on rapidly triggered UI | transition or spring |
| `transition: all` | named properties |
| hover motion without the hover media query | gated hover |
| motion without a reduced-motion path | fade or nothing |
| animation on keyboard-triggered UI | none |
