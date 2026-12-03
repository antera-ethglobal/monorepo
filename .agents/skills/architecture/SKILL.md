---
name: architecture
description: "Design and review a system's structure: modules, interfaces, seams and how they are tested. Use when designing a new system, module or interface, when choosing where a seam goes or how something will be tested, when the user asks for an architecture or design review, asks how a system should be structured or restructured, or plans a large refactor across modules, even if the user never says architecture. Not for small cleanups, single-function refactors or reviewing a diff."
---

# Architecture

Good structure puts a lot of behaviour behind small interfaces, so callers learn little and a change lands in one place. This skill covers designing that structure and reviewing an existing one.

## Vocabulary

- **Module:** anything with an interface and an implementation: a function, a class, a package.
- **Interface:** everything a caller must know to use it: the signature, but also ordering, error cases, required setup.
- **Deep vs shallow:** a deep module hides a lot behind a small interface; a shallow one makes callers know nearly as much as its own code does. `saveGame(player)` that handles the format, the path and old versions is deep. `openSave()`, `writeHeader()`, `writeDeck()` and `closeSave()`, which every caller must call in order, are shallow. Deep modules give callers more per thing learned, and keep a change in one place.
- **Seam and adapter:** a seam is a place where behaviour can be swapped without editing it there; an adapter is what fills it. The save store is a seam, with a file adapter in the game and an in-memory one in tests.

Principles:

- **Deletion test.** Imagine deleting the module. If its complexity reappears in every caller, it earns its keep; if it just vanishes, it was a pass-through.
- **The interface is the test surface.** Tests use the module the way callers do. Needing to test past the interface means the module has the wrong shape.
- **One adapter is a guess, two are a seam.** Don't add a seam until two things actually fill it, such as production and test.

When writing to the user, pair each term with a concrete case from their code: not "the save module is shallow" but "every caller of the save code calls four functions in order".

## Designing

- **Start from the callers:** what they need, the rules that must always hold, and the project's existing decisions and patterns.
- **Sort each dependency**, since it decides how the module is tested:
  - in-memory only: test it directly;
  - has a local stand-in (SQLite in memory, a temp folder): test with the stand-in;
  - your own remote service: a seam with two adapters, HTTP in production and in-memory in tests;
  - third-party (Stripe): passed in, mocked in tests.
- **Make it testable:** take dependencies as parameters instead of creating them inside; return results instead of changing state where you can.
- **Design it twice** when the module is hard to change later because many things will depend on it. Have three subagents design radically different interfaces in parallel: one with the fewest entry points, one where the most common call is trivial, one with a different seam placement. Each returns the interface, a short usage example, what it hides and its trade-offs. Compare them on depth and where a change would land, then recommend one, or a mix. For a small module, design it yourself.
- **Show the user** the recommended design with a short usage example. Once agreed, record the decision where the project keeps its decisions.

## Reviewing

- **Scope:** the whole system, unless the user names an area. Read the project's decisions and glossary first.
- **Map first:** list the main modules and what depends on what. For a large system, have read-only subagents explore one area each and report friction with `path:line`. The judgement stays with you.
- **Look for friction:**
  - understanding one concept means jumping between many small modules;
  - an interface nearly as complex as the code behind it;
  - logic pulled out only to be tested, while the bugs hide in how it's called;
  - modules reaching into each other's internals, or depending on each other in a cycle;
  - parts that are hard to test through their interface;
  - one concept named differently in different places.
- **Apply the deletion test** to every module you suspect is shallow.
- **Recorded decisions:** show a candidate that goes against one only if the friction is real, and mark it.

Write the report to `.plans/architecture.md` (add `.plans/` to `.gitignore` if it isn't there). Each candidate has:

- the files;
- the problem, shown with a concrete case from the code;
- the proposed change in plain words;
- what gets better: tests, where future changes land;
- a strength: strong, worth exploring or speculative.

End with the candidate you'd do first and why. In the chat, show one line per candidate and a Mermaid diagram of the top one, before and after. Don't design interfaces yet: ask which candidate to explore. The chosen one then goes through designing, above.

When the user is done with the candidates, move the ones they want to keep to wherever the project keeps open proposals, then delete the report.

## Carrying out a change

- **Pin the behaviour first.** Before moving code, write tests at the new interface's level that pass on the old code, such as a `saveGame`/`loadGame` round trip before the four save helpers are merged. They are the safety net for the move.
- **Replace, don't layer.** Once the tests at the new interface pass, delete the old tests on the shallow pieces. They test internals that no longer exist.
- **Large changes get a step-by-step plan first.** Each step leaves the project working. Move callers over step by step, and remove the old interface when no caller is left; keep it only as long as the project's stage requires.
- **Record the decision** where the project keeps its decisions once the change is done: what was merged, and why.
- When it's done, have the whole change reviewed once before reporting it.
