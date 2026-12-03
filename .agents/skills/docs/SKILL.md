---
name: docs
description: "Project documentation for agents: decision records, glossary and open questions. Use when a decision, term, open question or proposal comes up in conversation, before starting work in a project that has docs/glossary.md or docs/decisions/, when setting up a project's docs, or when editing those files, even if the user doesn't mention documentation."
---

# Docs

A project keeps what the code cannot show in three places:

```
docs/
  decisions/<topic>.md   # decisions worth remembering, one file per topic
  glossary.md            # the project's own terms
  open.md                # open questions and unapproved proposals
```

The standard is only these three. Don't add descriptions of how a system works: the code shows that, and a separate description drifts from the code and starts to contradict it. Other files a project keeps in `docs/`, such as guides for end users, are not part of the standard; leave them alone.

Only the user decides. Your own ideas are proposals until the user explicitly approves them.

## Setup

If a project has none of these files yet and a decision, term or open question comes up, offer the setup once. If the user declines, don't offer it again in that project. If the user asked you to note or record something, that request covers the setup too: create the files and record it, but still ask before adding the AGENTS.md section.

When the project is set up, create:

- `docs/glossary.md` with only the `# Glossary` heading.
- `docs/open.md` with `# Open`, then empty `## Questions` and `## Proposals` sections.
- `docs/decisions/.gitkeep`, so git tracks the empty folder.

If `docs/` already holds other files, ask first where the standard goes: next to them, in another folder, or next to them after tidying the existing files (moving a `proposals.md` into `open.md`, moving guides for end users to their own folder). Move or delete an existing file only after the user approves. If another folder is chosen, use it in place of `docs/` everywhere, the AGENTS.md section included.

Then show the user this section for AGENTS.md and add it only after they approve. It holds the rules that apply in every session, because AGENTS.md is always loaded and this skill is not.

```md
## Docs

- `docs/glossary.md`: project terms. Use them in code, tests, commits and messages; never the _Avoid_ words.
- `docs/decisions/<topic>.md`: recorded decisions. Read the ones touching your area before work. If your work contradicts one, stop and ask.
- `docs/open.md`: open questions and unapproved proposals. Only the user decides.
- At the end of each task, check: did a term, decision or question appear, or did a question close? Update the docs in the same change. Use the `docs` skill to write them.
```

## While working

- **Read first.** Before working in an area, read the glossary and the decision files whose names touch that area. You don't need the whole folder.
- **Speak the glossary.** Use its terms in code names, tests, commits and proposals, never the words listed under _Avoid_. If a concept you need is missing, either you are inventing language the project doesn't use, or the glossary has a real gap; tell the user which.
- **Flag contradictions.** If your work would contradict a recorded decision, stop and tell the user before going on. Decisions are not overridden silently. Likewise, when new information weakens a decision, raise it.
- **Same change.** When code or a decision changes, update the affected docs in the same change. Docs left for later get forgotten and then mislead the next session.

## Decisions

Offer to record a decision only when all three hold:

1. **Hard to reverse:** changing your mind later has a real cost.
2. **Surprising without context:** a future reader would ask "why did they do it this way?"
3. **A real trade-off:** there were genuine alternatives and one was picked for reasons.

If any is missing, don't record it: an easy decision is simply reversed, an obvious one raises no question. Propose the record; write it once the user agrees. A user who asks you to note or record a decision has already agreed.

Each topic has one file, named after the topic (`saving.md`, `auth.md`). A decision is a heading and one to three sentences: the context, the decision and why. Add the rejected alternative only when the reason for rejecting it isn't obvious, so nobody proposes it again.

```md
# Saving

## Players can save at any time
In coop a crash or a lost host would cost everyone their progress, so there are no save points.
Rejected: saving only at rest stops. A crash would lose too much progress.
```

When a decision changes, edit it in place. The file always shows the current state; git keeps the history. No dates, numbers or status fields.

## Glossary

Only concepts specific to this project. General programming terms (cache, timeout) stay out even if the project uses them a lot, and so do implementation details such as class or file names. The glossary is not a spec or a scratch pad.

```md
**Body**:
The chassis and shell of a vehicle that parts attach to.
_Avoid_: car, shell, frame
```

- Define what the term is, not what it does, in one or two sentences.
- Be opinionated: when several words name the same thing, pick one and list the rest under _Avoid_.
- Group terms under subheadings when natural clusters appear.

Write a term the moment its meaning is settled in conversation; no approval needed, since it was settled with the user. If the user uses a term in a sense that differs from the glossary, say so at once and ask which is meant.

## Open questions and proposals

`docs/open.md` holds only what is still open, grouped by topic headings within each section.

```md
## Questions

### World
- How do tire tracks in mud work? Options: decals only, or real terrain deformation. Decided when terrain work starts.

## Proposals

### World
- A photo mechanic: fits a road trip and creates shared memories in coop.
```

- A question is one bullet: the question, the options if any, and when it will be decided.
- Your own ideas go under Proposals until the user approves them.
- When a question is answered or a proposal approved, delete the item. Record the outcome as a decision if it passes the three conditions; otherwise it lives in the code or the glossary.
- When a proposal is rejected, delete it. If the reason isn't obvious, add it as "Rejected" under the related decision.

## Size

One file, one topic. When a decision file starts covering a second topic, split it. Propose splitting any docs file that grows past 300 lines: long files cost context and hide details.
