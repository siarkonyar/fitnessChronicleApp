# Label today with the current program day

- Date: 2026-12-30
- Status: Accepted

## Context

Home shows today's program day and today's label, but they were independent.
Siar asked that the label follows the program day when a day is selected,
changed, or reached automatically.

## Decision

`useActiveProgram` assigns the label of the program day to today after the user
selects a program or a day, and when the program advances to a new date.

- Program days hold a copy of a label, so the user's own label is matched by
  description, as elsewhere.
- A day without a label (a rest day, or a label the user deleted) removes
  today's label only after a choice of the user, and only if the program uses
  that label. Other labels were chosen by the user and stay.
- An automatic advance saves the label before the day. If the label fails, for
  example offline, the next launch tries both again.
- Unselecting a program leaves today's label.

## Alternatives considered

- Saving the day first: a failed label would then be lost for that date.
- Always clearing the label on a rest day: it would delete labels the user
  planned in the calendar.

## Changes

- New `lib/programDayLabel.ts`; `useActiveProgram` calls it.
- Choosing a day also saves today as its date. With an older date, the days
  since then would be added to the choice.

## Consequences

A label planned for today in the calendar is replaced when the program advances
to a day with a label. Days on which the app was not opened get no label.
Changing the label by hand does not change the program day.
