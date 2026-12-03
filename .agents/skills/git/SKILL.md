---
name: git
description: "How to use git: commits and pushes, commit messages, branches and worktrees, merges and history. Use whenever committing, writing a commit message, offering to commit, pushing, creating a branch or worktree, merging, amending, or about to run a git command that changes history or discards changes, even if the user only says \"commit\" or \"save this\"."
---

# Git

## Git

- Commit and push only after the user says yes. Offer a commit when work is ready; ask about pushing once, when the whole job is done.
- Everyone works on `main`: no remote branches, no pull requests. Propose a local worktree before bulk or parallel work.
- Before a push, `bun run check` passes and `main` is up to date with `origin/main`.
- Never run a command that discards uncommitted work without asking.
- Use the `git` skill for commits, branches, merges and history.
```

A project's own rule wins when it is stricter. Example: a project where the agent never commits, only suggests the message.

## Permission

Commits and pushes are the user's call, because they publish work under the user's name.

- Commit only after the user's yes. You may offer a commit whenever a piece of work is ready ("The fix works and the tests pass. Commit it?"). When the user says commit, or yes to your offer, commit right away and report what you committed; don't show a plan first.
- Push only after the user's yes. Ask once, at the end, when the whole job is done, not after every commit. When the user says yes, push.
- Tags and releases need an explicit request each time.

## What goes into a commit

There is no plan step before a commit, so these checks are what keeps a wrong file out.

- Read the whole diff before committing.
- Never commit secrets: `.env*` files, private keys and certificates (`*.pem`, `*.key`, `*.p12`), credential files, or token-like strings (`sk-ant-`, `ghp_`, `github_pat_`, bearer tokens). If you find one, stop and tell the user.
- Gitignored files stay out; never use `git add -f`. If the user names an ignored file, point out the conflict and ask.
- Commit only the files you changed for this work. Other sessions may work in the same folder, so stage by explicit path and never use `git add -A` or `git add .`. If the diff holds changes that aren't yours, leave them and mention them in your report.
- One commit is one piece of work: a fix, a feature, a task. Its code, config and docs go together; unrelated work goes into separate commits. Keep commits small.
- Run `bun run check` from the repo root. If it fails, show the failure and don't commit.

## Messages

Match the style of the repository's `git log`. If it has no clear style, use Conventional Commits:

```
type(scope): subject
```

- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`. The scope is optional and names the area (`web`, `api`).
- Subject: imperative, lowercase, no trailing period, at most 72 characters; shorter is better. Describe the change in plain words, as the user would notice it: `fix(web): keep the cart count after a page reload`.
- Body only when the reason isn't obvious from the subject: a few plain sentences on what changed and why. No bullet lists, no file-by-file walkthrough, no restating the diff.
- No attribution lines in commits: no `Co-Authored-By`, no "Generated with".

## Branches and worktrees

- Commit on the current branch. Don't create or switch branches unless the user asks.
- Bulk or parallel work belongs in its own worktree on its own branch, so it can't collide with other work in the main folder. Examples: a job that runs overnight, another session already working in the same repository, a refactor touching dozens of files. Before starting such work, propose the worktree and wait for the user's yes.
- When the work is done, merge it into `main` with a merge commit whose subject summarises the work: `Merge night/perf: tree impostors for far forests, grass culling behind the camera`. A merge needs the user's yes, like a commit.
- After merging, remove the worktree and delete the branch. Left-over worktrees and branches pile up and confuse later sessions.

## Shared main

Several developers and their agents push straight to `main`. There are no remote branches and no pull requests, so nothing checks a change before it reaches everyone.

- Bring `main` up to date before starting work and before pushing: `git pull --rebase`, or `git pull --rebase=merges` when you hold an unpushed merge commit, so the merge survives.
- If a push is rejected because `origin/main` moved, pull the same way, run `bun run check` again, then push. Never force push `main`.
- Worktree branches stay local. Don't push them.
- A broken `main` stops every developer and agent. If `main` fails `bun run check` after your push, fixing or reverting it comes before any other work.
- If a pull conflicts in a file your task doesn't own, stop and tell the user; don't resolve it by guessing what the other change meant.

## History

- You may amend your own unpushed commit with a small follow-up fix to the same work without asking, such as a typo you just noticed. Say so in your report. This keeps "fix typo" commits out of the history.
- Never rewrite pushed history; others may have built on it. Force push only when the user explicitly asks.
- Never use `--no-verify`, and don't run hooks by hand; they run on commit. If a hook fails on something mechanical that doesn't change behaviour (formatting, a lint fix), fix it, commit again and mention it in your report. Otherwise show the failure and stop.
- Never run a command that discards uncommitted work without asking: `git reset --hard`, `git checkout -- .`, `git restore .`, `git clean -f`, `git stash drop`, `git branch -D`. The work it removes may belong to another session and can't be recovered.
