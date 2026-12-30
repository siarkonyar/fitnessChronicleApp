# Keep the label button full width in the program form's day cards

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-30-fit-label-button-to-label.md, which still holds for Home and Calendar

## Context

The label button became as wide as its label everywhere. Siar wants it to fill
its container in the day cards of the Create program page.

## Decision

In a day card the button is as wide as the card, with a label and on a rest
day. Home and Calendar keep the button that fits its label.

## Alternatives considered

None discussed.

## Changes

- `AssignLabelButton` takes `isFullWidth`, which `AddProgramDayCard` passes.

## Consequences

Edit program changes too, because both pages share the form.
