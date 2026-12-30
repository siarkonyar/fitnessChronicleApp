# Share the label collection placeholder with the calendar

- Date: 2026-12-30
- Status: Accepted

## Context

The calendar used separate emoji messages for empty days. The past-day message assumed that a missing log meant the user rested.

## Decision

Use the label collection's muted icon, heading and description for all empty days. Keep the logging action available today and explain when logging becomes available for future dates.

## Alternatives considered

Separate layouts would duplicate the label collection styling.

## Changes

Extracted EmptyState from LabelList and used it in ExerciseLogByDate. Added tests for past, present and future selections.

## Consequences

Both screens now share spacing, typography and theme colors. Each screen chooses its own icon and copy.
