---
name: review
description: "Review code changes and act on review feedback. Use when the user asks to review a branch, commit range or uncommitted changes, when large work of your own is finished and about to be reported as done, and whenever review feedback arrives (a pasted review, a reviewer subagent's report), even if the user never says review."
---

# Review

A review finds the problems that matter in a change and nothing else. Its worst failure is a confident finding that turns out to be false: the author spends time on it and stops trusting the rest.

## What is reviewed

- **The diff.** Review what the user named: a commit, a branch, `main`, `HEAD~5`. Take the diff with `git diff <point>...HEAD`; the three dots compare against the merge-base. With nothing named, review the uncommitted changes if there are any, otherwise everything since the branch left the main branch. If the ref doesn't resolve or the diff is empty, stop and say so.
- **The intent.** Before reading code, find out what the change is meant to do: commit messages, the task on the team board, a plan file. If there is none, don't ask; review correctness and project rules only, and say in the report that the change was not compared against a request.
- **The rules.** Read the files that say how code is written in this project (AGENTS.md, CONTRIBUTING.md and similar). A project rule beats any general advice below. Skip whatever a linter or formatter already enforces.

## What to look for

Start with whether the change does what was asked, then whether it is correct. These matter most.

- **Against the request:** what was asked but is missing or half done; what was added without being asked; what looks done but is done wrong. Where the request is silent, a reasonable user's expectation counts: if the spec never mentions an empty save slot, crashing on one is still a bug.
- **Correctness:** edge cases (null, empty, boundaries), error paths, off-by-one, races, inconsistent state.
- **Simplicity:** duplicated code; an abstraction used in one place or a parameter nobody asked for; a new condition bolted onto an unrelated flow; a copy of a helper that already exists; a refactor that moves complexity instead of removing it; a name that doesn't say what the thing does. These are judgement calls, so mark them as possible. Name the concrete fix ("turn these three `if`s into one map"), not "this is complex".
- **Security and performance:** only when the change touches user input, permissions, secrets, queries or code that runs in a loop.
- **Tests:** if the change adds tests, check by experiment that they catch something: flip a condition the change adds (`&&` to `||`), run the tests, restore. Tests that stay green are a finding. So is a test that guards nothing costly, such as UI looks or simple CRUD: it is code to maintain for no protection.

## Before reporting

- **Check every finding.** Before it goes in the report, follow the changed code to its callers, guards and tests, and drop the finding if they rule it out. "`slot` may be null" dies if every caller already checks it. Never comment on code you haven't read.
- **Old or new.** Mark a bug that existed before the change as pre-existing, apart from what the change broke.
- **Zero is valid.** A clean change gets a report with no findings; don't invent one to look thorough. But never say "looks good" without having looked.
- **Read-only.** Don't change the code, the index or HEAD. Running the tests and the app in the project is fine. Look at other revisions in a separate worktree. Run the test experiment, which edits code, in a temporary copy: a worktree for committed work, a copy of the project for uncommitted work, so the user's changes are never at risk.
- **Run it yourself.** Run the tests and the build rather than trusting that the author did.

## The report

Grade each finding by what the user would get if the change shipped as it is:

- **Critical:** broken behaviour, data loss, a security hole.
- **Important:** a missing requirement, bad error handling, a real test gap.
- **Minor:** everything else, including nits.

Each finding is two or three lines: `file:line`, what is wrong, why it matters, and the fix if it isn't obvious. Put the finding with the most impact first. A few sure findings beat a long list: if there is one structural problem and ten nits, the structural problem is the review. Leave out praise and general recommendations.

```
Reviewed: feature/slots vs main (4 commits)
Critical
- save.js:12 loadGame throws on an empty slot. The menu calls it on start, so a fresh install crashes. Return null when the file is missing.
Minor
- menu.js:3 (pre-existing) unused import.
Not checked: the UI was not run.
Verdict: not ready, one fix needed.
```

End with what you didn't check and a verdict: ready, ready after fixes, or not ready, with a one-sentence reason.

When you review someone else's change, report only: don't fix anything, and post nothing to GitHub unless the user asks.

## A fresh reviewer for your own work

You share your own blind spots. When large work of yours is done (many files, or work that needed a plan), have it reviewed once by a fresh subagent before telling the user it's done. Skip this for small changes; do it whenever the user asks.

Give the reviewer what was built, the request or plan, the diff range (base and head) and the project rules, and tell it to follow this skill. Don't give it the session history or your own reading of the change: it should judge the work, not your reasoning. The reviewer stays read-only and starts no subagents of its own.

Without a subagent tool, review your own work as a separate pass and say in the report that it is a self-review, not a fresh one.

## Large reviews

When a diff is large, whether the user asked for the review or it is your own work, don't read it all in the main context. Split it by area (save system, menu UI, tests) and give each area to a subagent on a cheaper, faster model, all in parallel. Add one more that compares the whole diff with the request, because a missing feature doesn't show inside any single area. This keeps the main context small and finishes sooner.

Then merge the reports, remove duplicates, and check every finding yourself as above before it goes into your report. Cheaper models report more false findings, and this check is what makes them safe to use.

A diff of a few files is not split: read it yourself if the user asked for the review, or use one fresh subagent if it is your own work.

## Receiving a review

Feedback from a reviewer subagent, a bot or a pasted review is a set of claims to check, not orders.

- **Check each item in the code first.** Is it right for this code? Does it break something? Is there a reason for the current shape? "Remove the legacy code" is wrong if the app still targets an OS version that needs it.
- **Ask about unclear items** before applying them. Clear, independent items don't need to wait.
- **Check usage before building out.** If a reviewer asks for something to be "done properly", search for its callers first. If nothing calls it, ask: "Nothing calls this endpoint. Delete it instead?"
- **Push back on wrong items** with the code or a test that shows why. An item that contradicts a decision the user made goes to the user; don't apply it.
- **Fix in order:** blockers (crashes, security) first, then simple fixes, then complex ones, testing each.
- **Who asked decides what gets fixed.** Items the user passed on to you get fixed once checked, Minor ones included. From a review you started yourself, such as a fresh reviewer on your own work, fix Critical and Important items and list Minor ones for the user to decide.
- **Reply in place.** Answer an inline GitHub comment in its own thread, not as a new top-level comment.
