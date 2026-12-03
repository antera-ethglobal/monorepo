# Review, remove, find

Three jobs that share the gate in SKILL.md and differ in direction: judging existing motion, taking motion out, and finding where motion is missing. For a whole codebase, go category by category: purpose and frequency, curves and durations, origin, interruption, performance, accessibility, consistency with the project's tokens, missed opportunities.

## Reviewing

Flag on sight: zero-scale entrances, ease-in on UI, motion on keyboard-triggered or 100+-a-day UI, keyframes on rapidly triggered UI, `transition: all`, ungated hover motion, no reduced-motion path, a gesture whose release ignores velocity.

Fix in this order, stopping when the problem is gone:

1. delete the motion;
2. reduce it;
3. fix the curve or spring;
4. fix the origin and physical rules;
5. make it interruptible;
6. move it to cheaper properties;
7. fix asymmetric timing;
8. polish;
9. accessibility and consistency.

Report as a table:

| Where | Before | After | Why |
| --- | --- | --- | --- |
| `Toast.tsx:42` | `@keyframes slideIn` 400ms ease-in | transition 350ms ease-out | Rapidly triggered: keyframes restart; ease-in delays it |

## Removing and reducing

Reduce before deleting when the motion has a purpose:

| Found | Becomes |
| --- | --- |
| Hover scale or lift | Color or opacity, ≤150ms |
| Slide or scale entrance on frequent UI | Opacity, 150ms |
| Duration over 300ms (outside modals, drawers, sheets, toasts) | 200–250ms |
| Stagger over 80ms per item or 300ms total | 30ms per item, or none |
| Infinite loop | Runs once |

If the reduced version no longer serves its purpose, delete it.

Removal hazards, check each before deleting:

- an element that starts hidden (initial `opacity: 0`, a fill mode) and was only revealed by the animation stays invisible;
- code waiting for the animation to end (an end event, an exit callback, a timeout matched to the duration) never runs;
- an unmount timed by the exit animation now happens at once;
- a layout animation was hiding a jump;
- focus moved after the motion finished;
- tests that wait for or assert on the animation.

Clean up what's left: orphaned keyframes, animated wrappers that no longer animate, empty presence wrappers, unused motion tokens. If the animation library is no longer used, propose removing the dependency.

The report has three parts: **Removed and reduced**; **Kept**, required, each with the reason it stays; **Cleanup**.

## Finding opportunities

Where to look:

- buttons with no press response;
- state that teleports (a value or panel that changes with no transition);
- accordions that snap open;
- popovers that appear without an origin;
- grids that arrive all at once;
- gestures without physics;
- rare moments that feel flat (first success, completion).

Run each candidate through the gate. Propose at most 5–7, each with exact values. A **Rejected** list is required: candidates considered and turned down, with the reason (usually frequency or purpose).
