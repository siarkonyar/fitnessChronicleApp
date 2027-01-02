# Leave the streak out of the Home Screen widget for now

- Date: 2027-01-01
- Status: Accepted
- Related: issue #93; replaces 2027-01-01-separate-streak-widget.md

## Context

After seeing both widgets on the emulator, the user asked to delete the small streak widget for now.

## Decision

- Only the training days widget (4x2) stays. It shows the grid alone: 15 weeks on iOS, and 10 to 15 on Android, whichever fills its size.
- The streak is no longer sent to the widget.

## Alternatives considered

None discussed.

## Changes

- Removed both `StreakWidget` layouts, their entry in `app.config.js`, and the streak from `lib/trainingWidget.ts` and `hooks/useTrainingWidget.ts`.

## Consequences

- To bring the streak widget back, start from commit 152a9f1. It needs a new native build.
