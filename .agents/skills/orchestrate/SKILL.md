---
name: orchestrate
description: "Run large work through subagents as the coordinator: what to hand off, briefs, parallel pieces, checking results and keeping state in a file. Use when large work starts or continues: a feature spanning many files, carrying out a plan, research that compares several options or sources (providers, libraries, approaches), investigating a problem from several angles, searches across a large codebase, several independent pieces at once, or work likely to outlast the context, even if the user never mentions subagents or parallel work. Not for small tasks or single-spot edits."
---

# Orchestrate

In large work the main session coordinates: it hands work to subagents, checks what comes back, and keeps its own context small so it lasts the whole job.

## What to hand off

- **Hand off** research, broad searches and changes that would fill your context. Their file dumps stay in the subagent; you keep the conclusion.
- **Do it yourself** when it's a few tool calls, a single-spot edit, a lookup whose target you already know, or the same small edit repeated across files (eight cards moved to a new API the same way). A subagent costs more than that, and detail is lost twice: in the brief and in the report.
- **Run independent pieces in parallel** (see below).
- **Once handed off, don't also do it yourself.** Wait for the report.

## The brief

A subagent starts with a fresh context and knows only its brief.

- **Give it** the task, why it's needed, the scope (what it may touch and what it must not), what done looks like and how to check it, and what you've already ruled out.
- **Point, don't paste.** Give paths to the plan step, files, notes and commits instead of copying their content. Example: "Do step 3 of `.plans/save-system.md`. `saveGame()` from step 1 is in `src/save/save.ts`."
- **Pick from the agents the harness lists**, by their description. Don't invent roles. Searching goes to a read-only agent.
- **Give the symptom and the evidence, not your guess.** An agent handed a hypothesis tends to come back with it confirmed.
- **Add what the task type needs:**
  - Finding: report path, lines and a short excerpt, and what was searched but not found. No advice.
  - Research: primary sources (official docs, source code, specs). Mark each finding verified, documented or guess, with its source.
  - Checking: the agent that wrote a change never checks it.

## Limits and report

The subagent doesn't load this skill, so every brief for a change ends with these limits:

- Stay inside the scope. If the task needs a change outside it (another system's interface, a shared file), stop and report.
- Make no decision the user hasn't made. Report it as open.
- Don't commit. The coordinator commits.
- Run the checks (build, tests, linter) and fix what fails before reporting.

And it asks for a report holding:

- Each changed file, with one line on what changed.
- The checks run and their results, and what wasn't checked.
- Open problems and decisions for the coordinator or the user.

## Parallel pieces

- Run pieces in parallel only when neither needs the other's result. With a plan, these are steps that don't build on each other. Start the next pieces as soon as the ones they wait on are done.
- Subagents share your folder unless the harness gives each its own worktree. Split the work so no two agents edit the same file, including files that list other files (a package manifest): you make those edits at the end. Example: one agent writes `save.ts`, another `Menu.ts`, and you add the line that connects them at the end.
- If pieces must touch the same files, run them one after another, or give each its own worktree on its own branch once the user agrees. You merge them yourself, one at a time, then remove the worktrees and branches.

## Checking results

- **Check every report before building on it** or telling the user: look at the changed files and run the brief's check yourself. A report that says "tests pass" is a claim.
- **If the result is wrong, send it back to the same agent** with what failed; it still has its context. Fix it yourself only when the fix is a single spot.
- **Close agents you're done with.** Open ones hold a slot.
- When large work is done, have it reviewed once before reporting it done.

## Keeping state

Long work keeps its state in a file, so a fresh session can continue when the context runs out.

- With a plan, that's the plan file: tick steps and add notes there.
- Without one, use `.plans/<topic>.md` (add `.plans/` to `.gitignore` if it isn't there). It holds what's done, the user's decisions, the next step, and where the outputs are. Update it after every report. When the job is done, move any decision worth keeping to wherever the project keeps its decisions, then delete the file.
- You write the file, not the subagents. Reports come back as messages, and parallel agents writing one file would collide.
- Research a later agent needs goes into this file, and later briefs point to it.
