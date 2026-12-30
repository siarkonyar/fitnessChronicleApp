# Centre the label button on Home as well as Calendar

- Date: 2026-12-30
- Status: Accepted
- Related: replaces 2026-12-30-center-calendar-label-button.md

## Context

The label button was centred on Calendar only. The user then asked for the same on Home.

## Decision

Home and Calendar centre the button once it shows a label. The program form keeps it at the start of the row.

## Alternatives considered

None discussed.

## Changes

- `TodayLabelCard` sets `isCentered`, as `ExerciseLogByDate` does.

## Consequences

- Not checked on a device yet.
