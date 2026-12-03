---
name: planning
description: "Write a step-by-step plan for long, well-bounded work and carry it out. Use when a large job with clear scope is about to start (a rewrite, a feature spanning many files, a migration, work that will outlast one session), when the user asks for a plan or to break work into steps, or when continuing work that has a file in .plans/, even if the user never says plan. Not for small tasks, quick fixes or prototypes."
---

# Planning

A plan is for long, broad work whose scope is already clear. It keeps what the conversation loses: the steps and which of them are done survive a compacted context and a new session.

Don't plan small work, and don't plan prototypes or exploration: they change along the way, and the plan would be out of date by step two. A small job never gets a long plan.

If the work spans independent subsystems, write one plan per subsystem, each leaving something that works on its own. A login screen and a payment system are two plans.

If an open decision turns up while planning ("are saves stored in the cloud or on the device?"), ask the user. Don't fill the gap with a guess.

## Slicing the work

- **Slice vertically.** Each step delivers something that can be tried end to end. Not "all tables, then all endpoints, then all screens", but "user can create an account" (table, endpoint and screen), then "user can log in".
- **Order.** What other steps build on comes first. The project works after every step. The riskiest step goes early, so that if it fails, nothing has been built on it yet.
- **Size.** A step is something that can be accepted or rejected on its own. Setup, configuration and docs are not steps; they go into the step that needs them, so there is no "Step 1: install packages". Split a step whose title needs "and", or that touches two independent subsystems.
- **Files.** Before writing steps, work out which files will be created and changed. Follow the project's existing patterns.

## What the plan holds

A plan holds the decisions the implementer can't make alone: which files, which names, and how each step is checked. A step is complete when only one reasonable thing can be written from it. It fails in two directions:

- **Too much:** code bodies. A plan longer than the code it describes has written the code.
- **Too little:** lines that decide nothing, such as "TBD", "handle edge cases", "add validation".

The plan starts with a one-sentence goal and the decisions it rests on, one line each. Each step has a title that names an outcome, the files and the names other steps use, and a check: what to try and what you should see. If the plan calls for a test, the step says which behaviour it pins.

```md
# Save system

Goal: players can save and load from three slots.

Decisions:
- Saves are JSON files in the user data folder.
- The game saves when the menu closes.

## Steps

- [ ] **1. The game can be saved to a slot**
  Files: `src/save/save.ts` (new), `src/menu/Menu.ts`
  Names: `saveGame(slot: number): Promise<void>`, used by step 3
  Check: close the menu; `slot-1.json` appears and holds the current level
```

## The file

The plan lives in `.plans/<topic>.md`, for example `.plans/save-system.md`. It is a working file, not part of the project: add `.plans/` to `.gitignore` if it isn't there.

If a plan for the topic already exists with unticked steps, ask before replacing it. It may be another session's work in progress.

## Before handing over

Check the plan once and fix what you find in place:

1. Everything asked for has a step.
2. Every line decides something, and no code is written out that the names and the check already determine.
3. Names match across steps: not `clearLayers()` in step 3 and `clearFullLayers()` in step 7.
4. The length fits the job.

Then show the user the step titles and the decisions as a short list in the chat, with the file path. Don't paste the whole plan. Start no work before the user approves.

## Carrying it out

- **Reread the step.** Before each step, read it again from the file. What you remember is a summary; the exact names are in the file.
- **Tick on evidence.** Tick a step only after its check ran in this session and showed what it should. A diff that looks right is not a check. If the check fails, find the cause instead of patching the symptom.
- **Note small deviations.** When the code differs from the plan in a technical detail (the plan says `utils/save.ts`, the file is `lib/save.ts`), decide, add one line under the step (`Note: save code is in lib/save.ts`) and go on.
- **Stop and ask** when something would change behaviour the user sees, when the plan no longer holds, when you are unsure, or when you see a better alternative that is easy to apply. Otherwise keep going without checking in between steps; the user already approved the plan.
- **Resume from the file.** After a compacted context or in a new session, take which steps are done from the ticks and `git log`, not from memory, and never redo a done step.

## Finishing

In the final message, list every note you added under the steps. It is the only place the user sees the decisions you made for them. Then delete the plan file. If it holds a decision worth keeping, move that decision to wherever the project keeps its decisions first.
