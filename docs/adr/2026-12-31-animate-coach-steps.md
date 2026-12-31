# Animate every coach tool and type the reply out

- Date: 2026-12-31
- Status: Accepted
- Related: 2026-12-27-stream-coach-replies.md

## Context

The coach's streaming bubble did not match the redesigned app. Three designs (A, B, C) were drawn for each state on the design canvas, and the user picked one per state.

## Decision

- Thinking and other steps that are not tools: the spinner with its text, as before. A finished step gets a small muted tick and muted text.
- Workouts and labels (B): a calendar of the read days. Trained days turn orange, then the label symbols land on them. A longer period is leafed through, its last three months only, and stops at the latest.
- Programs (B): the user's own program cards as a moving deck.
- Building a program (A): an orange card whose days fall into place.
- Reply (B): plain text on the page, typed out, below one row of bars, one per day up to the end of the search. The searched dates stand beside it only until the reply is finished; then the bars fill the row. How many fit decides how many days it shows, because the user can ask about a period of any length. A program follows as a compact orange card.
- Each tool stays on screen for at least 1.6 s, or 1 s once the reply has started, and a calendar of several months for 1.5 s per month, because tools often finish before an animation can be seen.

The 2026-12-27 record rejected a typewriter in place of real streaming. This one only smooths the pieces that really arrived, so that decision still stands.

## Alternatives considered

- The other two designs of each state: not chosen by the user.
- One spinner for each tool that runs in the same round: the screen shows one tool at a time, so a finished one gets its tick as soon as the next is shown.

## Changes

- `CoachReply` and `CoachSteps` replace `CoachProgressBubble`; the animations are in `components/ai/scenes/`.
- `ProgramProposalCard` is compact, and its days open the program details. `ProgramDayCard` is removed.
- Messages keep the steps of their reply on the device.
- Developer Tools has a "Coach Animations" screen with made-up turns.

## Consequences

- A fast reply can appear up to a few seconds later than it arrives.
- A new coach tool needs a scene of its own.
- The composer, the error banner and the disclaimer of the drawings are not built.
