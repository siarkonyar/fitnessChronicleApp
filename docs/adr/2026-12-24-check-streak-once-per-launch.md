# Check the streak once per launch

- Date: 2026-12-24
- Status: Accepted
- Related: found while working on issue #94

## Context

The splash screen resets a streak that has died since the last launch. Its effect depended on the whole mutation object, which is new on every render. Each update caused a render and each render another update, for as long as the splash was mounted. Signed out, every attempt failed at once and the loop could freeze the app.

## Decision

The effect depends on the stable `mutate` function and runs only for a signed-in user. The repeating had also hidden attempts made without a user, so removing the loop alone was not enough.

A failed check is not repeated. The next launch checks again.

## Alternatives considered

None discussed.

## Changes

- `app/index.tsx`: the effect described above.
- `__tests__/app/splash.test.tsx`: one update per launch, none while signed out, no repeat after a failure, and a refreshed streak.
- `hooks/useActiveProgram.ts` and its tests: the same fix for the program day.

## Consequences

- `hooks/useActiveProgram.ts` had the same dependency, so a failing save of the program day repeated without end. It now tries once per day and settings change. The effect watches today's date, because running on every render was also how it noticed midnight.
- After the update the splash refreshes the streak. It used to refresh the exercise names, which the update does not touch.
