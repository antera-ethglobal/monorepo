---
name: animation
description: "Decide whether and how UI should move, and build, fix, review or remove animations and transitions: easing, springs, durations, enter and exit, drag and swipe gestures, sheets, staggered groups, reduced motion, jank. Use whenever a task adds or changes motion in the interface, or the user says something feels off, slow, janky or unpolished when it moves, even if they never say animation."
---

# Animation

Motion that shouldn't exist is worse than motion with the wrong values. So decide first whether something moves at all, then pick the ingredients, and make the call yourself instead of offering a menu of options.

Values (curves, durations, spring numbers) live in [web.md](web.md), with CSS, React and the Motion library. Read it before choosing any value.

Read a detail file when the task needs it:

- [gestures.md](gestures.md): anything the user drags, swipes, flings or holds, sheets and drawers.
- [choreography.md](choreography.md): two or more elements moving together, staggered lists, view swaps.
- [performance.md](performance.md): motion that stutters, drops frames or gets worse with more content.
- [review.md](review.md): reviewing existing motion, removing or reducing it, or finding places that should move.

## 1. Should it move?

**Frequency decides first.**

| How often the user sees it | Motion |
| --- | --- |
| 100+ times a day: keyboard shortcuts, command palette, main navigation | None. |
| Tens of times a day: hover, list navigation | Color or opacity only, at most 150ms, or none. |
| Occasionally: modal, drawer, toast | Standard. |
| Rarely or once: onboarding, a success moment | Room for delight. |

Anything triggered from the keyboard doesn't animate.

**Name the purpose.** One of: feedback, spatial continuity (where it came from, where it went), a change of state, softening an otherwise jarring change, explanation (marketing and onboarding only), delight (rare moments only). If none fits, it doesn't move.

**Data stays still.** Values the user reads or acts on don't move for style: no mouse-tracking effects on a banking chart, no count-up on page load. A number moving from old to new after the user's own action is fine. On marketing pages, scroll reveals play once, not on every section.

## 2. Physical rules

- **Nothing grows from nothing.** An entering element starts slightly smaller and transparent, never at zero scale.
- **Origin.** A popover grows out of its trigger; a modal stays centered.
- **Press responds on press-down.** React when the finger or button goes down, commit when it comes up. A pressed control shrinks slightly.
- **In-between frames point at the outcome.** A panel opening upward grows up and out toward the finger, not from its own center.
- **Exit the way it came.** A toast that slides in from the bottom leaves through the bottom, which also makes swipe-to-dismiss obvious.
- **Slow where the user decides, fast where the system answers.** A hold-to-delete fills slowly at a constant speed; releasing it snaps back quickly.

## 3. Interruption

Anything triggered often (toasts, toggles, drags) gets interrupted. When it is, it continues from the value on screen and keeps its velocity; it never restarts from the beginning or hits a wall when reversed. Input is never locked while something animates.

## 4. Reduced motion

Fewer and gentler, not zero. Opacity and color changes stay; translation, scaling, parallax, depth changes and bounce go, replaced by a short fade (~200ms). Direct manipulation still tracks the finger 1:1; momentum and overshoot go. Groups that animate in sequence appear together. Avoid full-screen moving backgrounds and slow loops (about one cycle every five seconds is the worst for vestibular discomfort).

## 5. Before calling it done

- Watch it slowed down (2–5× or frame by frame): no double-exposed colors, no abrupt stop, the right origin, properties in sync.
- Try gestures on a real device; high refresh rates show what 60Hz hides.
- Imagine the fiftieth time today the user sees it.
- Say which parts can't be judged from code instead of guessing. "The motion is already right" is a valid result.

Report briefly: the gate decision, the values used, the code.
