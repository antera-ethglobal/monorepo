---
name: coding
description: "How to write and change code: scope, simplicity, comments, tests, verification, backward compatibility and checking APIs against the installed version. Use whenever writing, changing, fixing or refactoring code, adding tests, or when the user reports a bug in code you wrote, even if the user never mentions coding rules."
---

# Coding

## Coding

- Not live yet: no backward compatibility; delete old paths, reset data freely.
- Do only what was asked. Mention other problems you notice instead of fixing them.
- Keep code plain. Comment only what the code can't say.
- Test only what a costly, hard-to-notice bug would break. Passing tests don't prove the code is right; try the behaviour.
- Use the `coding` skill when writing or changing code.
```

The first line states the project's stage (see Project stage). Write it only if you know the stage; otherwise leave it out and ask when the question first comes up.

## Before coding

- For work beyond a small, clear change, state the assumptions you are building on.
- If a request can mean two different things, show both and ask; don't pick one silently. "Add sorting to the list" can mean a sort button for the user or data that always arrives sorted.
- Don't ask what you can find out from the code or docs: look first. If the request is clear and has one meaning, just do it.

## Simplicity

Write the least code that solves the problem.

- No features beyond what was asked.
- No abstraction for code used in one place.
- No options, settings or flexibility nobody asked for.
- No error handling for cases that cannot happen.
- If you wrote 200 lines and it could be 50, rewrite it.

Simple does not mean cutting corners. Skipping an edge case to save time is not simplicity; leaving out a setting nobody asked for is.

Validate data that comes from outside: user input, external APIs, files. Don't re-check values your own code passes to your own code. If a function can return null, its type says so; callers don't guard against nulls the type rules out.

## Scope

Every changed line should trace back to the request.

- Don't "improve" nearby code, comments or formatting, and don't refactor what isn't broken.
- Match the existing style, even where you would write it differently.
- When you notice other problems, such as a bug or dead code elsewhere, mention them; don't fix them without approval.
- Clean up after your own change: remove imports, variables, functions and old code paths that your change made unused. Leave dead code that was already there.
- Don't add legal, ethical or business-model commentary nobody asked for. If a concrete problem truly blocks the request, ask one focused question about it.

## Comments

Let names and structure carry the meaning. Write a comment only where the code cannot speak for itself: a non-obvious reason or constraint, a workaround, a platform quirk, a measured number, or a note someone must act on later. Keep it short, usually one line.

- No comment that restates the code, and no doc comments on obvious types and functions.
- No comments about the change itself ("changed to use the new API", "removed old validation"). That belongs in the commit message; in the code it is noise once the change is merged.
- No commented-out code. Delete it; git keeps the old version.

## Tests

Agents tend to write too many tests, then treat them as proof. Both are wrong: every extra test is code to maintain, and a test written with the same misunderstanding as the code passes and locks the bug in.

### When to write one

The default is no test. A test needs a reason: a bug there would be costly and hard to notice. That usually means money, stock, permissions, data loss, concurrency (two buyers racing for the last item) or tricky pure logic such as parsers and calculations. UI looks, simple CRUD, glue code, placeholders and what the type checker already guarantees get no tests.

Decide yourself which tests are worth it, and say in your report which ones you wrote and why.

- Test at the highest seam that reaches the behaviour: an API route or a public function, not internals.
- One test per behaviour, not one per edge case.
- Don't mock your own internal parts. A test that mocks them checks the wiring, not the behaviour, and breaks on every refactor.

### How far to trust them

- A passing test proves only what it asserts, nothing more.
- When the user reports a bug and the tests pass, the user's observation wins. Reproduce the bug in the real behaviour, then find whether the code or the test is wrong. "The tests pass" is never a defence.
- Take expected values from an independent source: the spec, a worked example, a known-correct value. Never run the code and copy its output into the test (snapshots included): that freezes whatever the code does today, bugs and all. `expect(total(items)).toBe(15)`, not `expect(total(items)).toBe(items.reduce(...))`.
- Before changing an expected value to make a failing test pass, decide whether the code or the test is wrong, and say which.
- Tests you wrote share your understanding of the task, including its mistakes. They don't replace trying the behaviour (see Verification).

## Verification

- Before starting, know what "done" looks like: what you will try and what you expect to see. For work with several steps, list each step with its check:
  ```
  1. Add the endpoint → verify: curl returns the new field
  2. Show it in the UI → verify: open the page, the field appears and survives a reload
  ```
- Run `bun run check` from the repo root: lint (oxlint), format check (oxfmt), typecheck and tests, the same command the pre-push hook runs. While working, run the quick part for the app you are in (`turbo run typecheck --filter=@repo/web`); run the full `bun run check` and `bun run build` at the end.
- Try the behaviour itself: run the app, use the changed flow, restart to check that data persists. This is the main check; passing tests don't show the feature works. Ask the user only about look and feel.
- A subagent's "no issues" is not verification. Look at the result yourself.
- If you can't try the behaviour (no device, an external service is needed), say so and name what was not tried. Don't write "should work".
- When the user corrects a mistake a tool could catch (a banned import, a file in the wrong folder), offer a lint rule or check for it, not only a written rule. A check catches it every time; a written rule only works when it's read.

## Project stage

Whether old code and data must keep working depends on whether the project is live, meaning it has real users or data worth keeping.

**Not live yet:** write no backward compatibility. No alias from an old name to a new one, no deprecated wrapper, no code that still reads the old format. Delete the old path in the same change. Migrations may be rewritten and data reset. Example: when the save format changes, write the new format and let old saves go.

**Live:** don't break stored data, save files or public APIs. Ask before a change that would. Example: players' existing saves must still load, so a converter is written if needed.

The project's AGENTS.md Coding section states the stage in one line. If that line is missing, don't ask up front. Ask once, the first time compatibility actually matters (for example, whether old data must still be read), and offer to add the line with the answer.

## Look it up

- Before writing a library or framework API name, signature, default value or config option, check the installed version: its version in the lockfile, the installed package's source or type declarations, then that version's docs. What you remember may come from another version; code written from memory compiles and looks right but targets the wrong version.
- When sources disagree, the installed code wins over the docs, and both win over memory.
- Measure before changing code for performance or calling something slow. Guesses about speed are often wrong by a large factor.
