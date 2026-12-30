# Make the label button as wide as the label it shows

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-30-implement-confirmed-designs.md

## Context

The button that assigns a label filled the whole row, also once it showed a short label. The user found that too long.

## Decision

With a label or a rest day, the button fits its content and stands at the start of the row. A long name can use the whole row and then wraps. Without a label the button stays full width.

## Alternatives considered

- Letting the name grow and shrink (`grow shrink`), so one class suits lists and the button: tried first and wrong. React Native keeps Yoga's old stretch behaviour, where a child that grows stretches a row that should fit its content.

## Changes

- `AssignLabelButton`, so Home, Calendar and the days of the program form all change.
- `LabelFace` takes `fitsContent`, with which its name only shrinks. Rows in label lists still fill their width.

## Consequences

- Not checked on a device yet. On Calendar the button stands left under a centred date.
