# Show only this and last week in the program widget

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; refines 2027-01-02-program-widget.md

## Context

Screenshots from the Android emulator showed the widget without a program. Early in the week it looked bare, said "0 days trained", and named last week's workouts as if they were from this week. It also kept showing old workouts for months.

## Decision

- Without a program it shows workouts of this and last calendar week only. When there are none, it shows the orange invitation to choose a program.
- Before the first workout of a week it counts last week instead of saying "0 days trained", and dates read "Last Wednesday".
- Days to come are faint squares, so the week always has seven.
- Android shows a third workout, because its 4x4 widget is taller. An iPhone has room for two.
- The rest day says "Today" on a line of its own, with the moon centred between it and "Rest". It first lay over the corner of the moon; the user wanted them apart.
- Widget content leaves missing values out instead of using null. Android refuses an update with a null in it, so a followed program never appeared there.

## Alternatives considered

- Counting seven days back instead of whole weeks. The user asked for last week as the oldest.

## Changes

- `lib/programWidget.ts`, `widgets/programTypes.ts`, `widgets/ProgramWidget*.tsx` and their tests.

## Consequences

- These changes need only a reload of the app, not a native build.
- The iPhone layout is checked by tests only, not on a device.
