# Gestures

For anything the user drags, swipes, flings or holds: sheets, drawers, carousels, sliders, swipe-to-dismiss, reorderable items.

## Two phases

- **Tracking:** while the finger is down, the element follows it 1:1. No easing, no spring, no lag.
- **Release:** when the finger lifts, physics takes over: the release velocity, momentum, a spring to the resting point.

Mixing these up is the most common gesture bug: easing during tracking feels laggy, and a timed curve after release ignores how the user threw it.

## While tracking

- Keep the grab offset: the element moves from wherever it was grabbed, it doesn't jump its center under the finger.
- Keep a short history of positions with timestamps to compute velocity at release.
- Ignore a second finger while one drag is active.
- Wait for about 10px of movement before committing to a direction, or a horizontal drag steals vertical scrolling.
- Double-tap delays every single tap, so recognize double-tap only where it exists.
- Linked values (backdrop dimming, a scale behind a sheet) are derived from drag progress, never run as separate animations.

## On release

- **Decide by projection.** Project where the element would come to rest from its release velocity, and snap to the nearest resting point: `projected = position + (velocity / 1000) * d / (1 - d)` with velocity in px/s and deceleration `d = 0.998` (0.99 feels snappier). A short fast flick and a long slow drag both end up right. For a simple dismiss without projection: close above ~500px/s or past 40–50% of the travel.
- **Hand the velocity to the spring.** The spring starts at the speed of the release, so there is no seam between drag and animation. A flick that decides to close and then closes from rest stalls visibly. Some APIs take velocity relative to the remaining distance: `velocity / (target - current)`.
- **Bounce only after momentum.** A release that carried speed may overshoot slightly (bounce 0.1–0.3); a slow release settles without bounce.
- **Snap back fast.** A slow return looks like the interface arguing in slow motion.
- **Soft boundaries.** Past a limit, resistance grows instead of stopping dead: `offset * dim * c / (dim + c * |offset|)` with `c = 0.55` and `dim` the size of the dragged dimension.

## Holds

Asymmetric: the hold fills slowly at a constant speed (around 2s for a destructive action), the release returns in about 200ms.

## Touch

- Test on a real phone; desktop emulation hides touch latency and 120Hz detail.
- Hit targets at least 44×44.
- With reduced motion, tracking stays 1:1; momentum and overshoot go.

## On the web

- Use pointer events with `setPointerCapture` so the drag survives leaving the element.
- Set `touch-action` for the drag axis (`touch-action: pan-y` on a horizontal carousel).
- Motion: `drag`, `dragConstraints`, `dragElastic` around 0.2, `dragMomentum={false}` when you run your own spring, and read offset and velocity in `onDragEnd`.
- Vaul: an edge-attached sheet uses `cubic-bezier(0.32, 0.72, 0, 1)` at 500ms; a small floating drawer about 200ms. Mark interactive children with `data-vaul-no-drag`.
- Prefer a spring on release. A CSS transition on release is acceptable only in a library-free CSS component.
