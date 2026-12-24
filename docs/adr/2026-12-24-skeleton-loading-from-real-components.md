# Draw loading screens from the real components

- Date: 2026-12-24
- Status: Accepted
- Related: issue #94

## Context

Screens showed a spinner or "Loading..." during their first load. We wanted a skeleton with the layout of each page that follows the page when its layout changes.

## Decision

The real components draw themselves as blocks inside a loading `SkeletonScope`, using sample data where they have none yet. There is no second layout to keep in step. Everything on the page pulses, titles and buttons included, and the page then appears at once.

Only a first load counts: nothing cached and a request in flight. Refreshes, errors and offline show the normal page. Slower extras (plan badge, plan card, last session, previous sessions, AI usage) load on their own so they do not hold the page back. After its first load, the calendar covers only the day grid or the selected day.

## Alternatives considered

- A hand-written skeleton per screen: drifts from the real layout.
- Measuring the real layout and replaying it: nothing to measure on a first launch.
- Pulsing only the unknown values: the user preferred the whole page.

## Changes

- New `SkeletonScope`, `SkeletonText`, `Icons`, `ThemedSwitch`, sample data, `useFirstLoad`, and shared query options in `lib/queries/`. The old `Skeleton` component is gone.
- All screens with a first load use them. Shared parts were split out: `CalendarDayCell`, `ProfileHeader`, `PreviousSessions`, and one `MeasurementToggle` in place of three copies.
- `__tests__/app/skeletons.test.tsx` compares each skeleton with its loaded page.

## Consequences

- Layout changes need no skeleton work, but new elements must use the skeleton-aware components. The tests name any that do not.
- The number of rows is a guess, so a list can still change height when it loads.
- The pulse starts one frame late on purpose: React Native's Animated throws if it starts while views are being replaced.
- The pulse ends with a short fade to full opacity instead of a reset. A native fade reports its last value late, which could undo a reset and leave the page faded.
- A scope without `fill` has no spare height, so `flex-1` on its child squashed the calendar's day section when a month had more or fewer weeks. The tests now reject that.
- `getUserSettings` no longer waits for its default unit to be saved. Offline, that write could have kept Home and Settings loading until the connection returned.
- `react-native-calendars` draws its own month title and day names, so those turn grey instead of becoming blocks.
