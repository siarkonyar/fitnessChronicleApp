# Centre the label button on Calendar only

- Date: 2026-12-30
- Status: Superseded by 2026-12-30-center-home-label-button.md
- Related: 2026-12-30-fit-label-button-to-label.md

## Context

The label button fits its label and stood at the start of the row. On Calendar the date above it is centred, so it looked out of line. The user asked to centre it there only.

## Decision

Calendar centres the button. Home and the program form keep it at the start of the row.

## Alternatives considered

None discussed.

## Changes

- `AssignLabelButton` and `DateLabelAssignment` take `isCentered`, which `ExerciseLogByDate` sets.

## Consequences

- Not checked on a device yet.
