# Add a large widget with today's workout

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; uses the look of 2027-01-02-glass-training-widget.md

## Context

The user asked for a very informative, large widget with the followed program, the day's label and its exercises. Designs were compared side by side, and the user chose each state.

## Decision

- Training day: today's workout on an orange tile, the next two days beside it.
- Rest day: a crescent moon of glass squares, "Rest", and the last workout's label without its exercises.
- No program: this week and the last two workouts, or an invitation to choose a program when nothing is logged.
- 4x4 only.
- The app works out the content of the next 14 days; the layouts only draw it. This keeps the rules in one tested place instead of in two layouts that cannot share code.
- On Android the moon is an image, because a widget there may hold only a few views.

## Alternatives considered

- Set squares, a strip of the whole program, or a poster instead of today and next.
- For the rest day: an empty tile, recent weeks, the last workout with its exercises, or the streak. The user liked none of these.

## Changes

- `widgets/ProgramWidget*.tsx`, `widgets/programTypes.ts`, `lib/programWidget.ts`, `lib/trainingWidget.ts`, `hooks/useProgramWidget.ts`, `hooks/useWidgetDays.ts`, `plugins/android/`, `app.config.js`.

## Consequences

- It appears only after a new native build.
- If the app is not opened for two weeks, Android asks to open it. An iPhone stays on the last prepared day, after 6 days.
