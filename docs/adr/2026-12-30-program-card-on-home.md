# Show the followed program on Home with the program card

- Date: 2026-12-30
- Status: Accepted

## Context

Home showed the current program day in a tile of its own, which opened a sheet
of day cards. Siar asked for the program card of the Profile page there, with
the day chosen from that card.

## Decision

Home's "Today's program" card holds `ProgramCard`. With its new `onChooseDay`
prop each day tile is a button that makes that day the current one, without a
sheet. Below the card, the current day's name and exercises stay as they were.

On Home the days therefore do not open the program details sheet, because the
same tap cannot do both. Profile and the Choose program sheet still open it.

## Alternatives considered

- Choosing the day inside the details sheet: a row there already opens and
  closes its day, and it would keep the extra step.

## Changes

- `ProgramCard` takes `onChooseDay`; `ChooseProgramDay` uses it and lost its
  sheet.
- `ProgramDayCard` is no longer selectable. Only the coach's proposal uses it.

## Consequences

One tap changes the day, so an accidental tap does too; another tap undoes it.
