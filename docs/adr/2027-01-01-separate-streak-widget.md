# Give the streak its own Home Screen widget

- Date: 2027-01-01
- Status: Superseded by 2027-01-01-remove-streak-widget.md
- Related: issue #93; replaces the layout in 2026-12-31-training-days-widget.md, whose other decisions still hold

## Context

The user found that the streak beside the grid took too much space.

## Decision

- The training days widget (4x2) shows only the grid.
- A second widget (2x2) shows only the streak.
- The room that the streak left goes to more weeks: 15 on iOS, and 10 to 15 on Android, whichever fills the widget's size. With ten weeks there would be empty space again, because the height limits the squares.

## Alternatives considered

- Keeping ten weeks in the wider grid: leaves empty space at the sides.

## Changes

- `widgets/StreakWidgetIos.tsx`, `widgets/StreakWidgetAndroid.tsx`, both training layouts, `lib/trainingWidget.ts`, `hooks/useTrainingWidget.ts`, `plugins/android/withWidgetRefresh.js`, and the new entry in `app.config.js`.

## Consequences

- A new widget needs a new native build.
- The app reads up to five months for the grid instead of four. Months before this one are still read once a day.
- Android allows ten children in a row, so its weeks are split over two rows side by side.
