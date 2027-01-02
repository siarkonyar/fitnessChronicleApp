# Make the iPhone widget cheaper to draw

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; refines 2027-01-02-glass-training-widget.md

## Context

On the user's iPhone the widget kept showing the old flat squares after the app had loaded the glass version. iOS draws every prepared day at once within a small memory limit, and the glass look had doubled the shapes. That this was the cause is likely, but not proven.

## Decision

- One shape per square draws the fill, the light and the rim.
- The app prepares the next 6 days instead of 14, which more than halves the work.

## Alternatives considered

- Keep two layers per square as on Android: twice the shapes for the same look.

## Changes

- `widgets/types.ts`, `widgets/TrainingWidgetIos.tsx`, `lib/trainingWidget.ts`.

## Consequences

- If the app is not opened for a week, the iPhone's grid stays on the last prepared day.
