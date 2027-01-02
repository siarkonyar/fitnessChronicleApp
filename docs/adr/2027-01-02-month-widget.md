# Add a large widget with the current month

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; uses the look of 2027-01-02-glass-training-widget.md

## Context

The user asked for a widget that shows the current month, with the same boxes and days as the existing widgets. It came from a suggestion for the large size: a month calendar with dates.

## Decision

- `MonthWidget` is a 4x4 widget on both phones, fed with the same data as the grid of weeks.
- Each square shows its date, and the label's emoji below it. Coming days show only their date. Today looks like any other day, as in the grid.
- Weeks start on Monday, as in the grid.

## Alternatives considered

- A large size of `TrainingWidget` on iOS: the same widget would then show weeks in two sizes and a month in the third.

## Changes

- `widgets/MonthWidgetIos.tsx`, `widgets/MonthWidgetAndroid.tsx`, `widgets/types.ts`, `lib/trainingWidget.ts`, `app.config.js`, `plugins/android/withWidgetRefresh.js`.

## Consequences

- It appears only after a new native build.
