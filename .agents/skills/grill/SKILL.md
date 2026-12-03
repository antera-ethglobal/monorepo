---
name: grill
description: "Question the user about a plan, decision or idea until every open decision is settled, before any work starts. Use when the user asks to be grilled, questioned or to stress-test a plan, and also on your own when a big plan is being made or something new is being decided and important choices are still open (a new feature, a rewrite, a product direction, a data format), even if the user never says grill. Not for small, clear tasks."
---

# Grill

Question the user until you both understand the plan the same way, and only then act on it. The subject can be anything: code, a product direction, a business call, a piece of writing.

## The questions

Treat the plan as a tree of decisions: settling one opens the decisions that hang off it. Only ask a question whose prerequisites are already settled. A question that depends on an answer you haven't heard yet waits, because asking it now means guessing at that answer. The test: if one answer could change another question's options or your recommendation for it, that other question belongs to a later round. "Should the blog have comments?" and "which spam filter?" don't go together, and neither do "what is this for?" and "how should it work?": the purpose usually decides the shape.

Choose how many questions to ask at once by the situation: one when a single decision blocks everything, several when they are independent. If you have a question tool, use it instead of plain text.

For every question:

- Give your recommended answer and a short reason. In a question tool, put the recommended option first and mark it. Skip the recommendation only when you have no basis for one.
- Put everything the question depends on inside the question itself, not in text before it, which the user may not see. Explain a new idea with a concrete example, not an invented label.
- In plain text, number the questions so the user can answer "1 yes, 2 B".

## Facts are yours, decisions are the user's

Never ask the user something you can find out: read the code, the docs, run a command. Show what you found, with its source, inside the question: "The game saves binary now (`save.ts:40`). Switch to JSON?" Hand broad research to a subagent if you can, and keep asking the questions that don't depend on it.

Decisions belong to the user. Never answer one yourself and move on. Small decisions with one sensible answer don't need their own question: list them as "I'm assuming:" so the user can veto any of them, and nothing is assumed silently.

## Sharpen the words

Vague words hide disagreements. When the user uses a vague or overloaded term, propose a precise one: "By 'player', do you mean the account or the character in the match? The code has both: `Account` and `Player`." When a term conflicts with how the code or docs use it, say so at once.

Test relationships with concrete edge cases: "If the player disconnects mid-sale, who keeps the card?" When the user says how something works, check whether the code agrees and raise any contradiction: "The code cancels whole orders, but you said partial cancellation is possible. Which is right?"

Once a term is settled, use that one name for the rest of the conversation.

## When talking can't settle it

Some questions can't be answered without something to look at: "one long form or three pages?", "should the card draw feel fast or heavy?". Don't rephrase them a third time. Offer to build a quick throwaway version to look at, leave the question open and continue with the others.

"I don't know" is a valid answer. Don't push; mark the question open and note your recommendation as an assumption.

If the user has accepted every recommendation for several rounds without giving reasons, ask the riskiest decision again once, briefly, so the plan is theirs and not just yours. If the questions keep multiplying because the scope is too large, propose splitting the work into smaller pieces first.

## Ending

Stop when no open decisions remain, or only ones waiting for something to look at. Write a short summary in the chat:

- **Decisions**, each with a one-line reason
- **Terms** that were settled
- **Assumptions**, including those from "I don't know" answers
- **Open** questions

> Decisions: Save format is JSON (editable by hand). Saving happens when the menu closes. Three save slots.
> Terms: "player" = the character in the match (`Player`); account = `Account`.
> Assumptions: The save file goes in the existing data folder.
> Open: Speed of the load animation (waiting for a throwaway version).
> Shall I start on this basis?

End by asking for confirmation, and write no code or files before it. If you started the grill yourself in the middle of a task, continue that task once the user confirms. Write the summary to a file only if the user asks.
