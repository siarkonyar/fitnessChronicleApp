# Fix the open bugs on one branch

- Date: 2026-12-30
- Status: Accepted
- Related: #108-#110, #119, #121-#123, #125-#129, #131-#141, #144, #145, #147, #148

## Context

Siar asked to fix every issue labelled as a bug except #124, have each fix
checked by a second model, and merge them into one branch.

## Decision

- **Own outbox for new exercises (#147):** each is stored on the phone before
  it is sent, under an ID chosen in advance. A repeat cannot double it.
- **Unreadable logs are left out and reported (#138, #123):** one bad log failed
  the whole day, which the calendar then showed as empty. A failed load now says
  so and offers "Try again".
- **Exercise names ignore capital letters (#126):** Firestore cannot, so queries
  ask for each known form of a name.
- **Android header (#148):** expo-blur ignored our blur after a cold start. The
  intensity is sent again after its setup, with a stronger fill.
- **No code change for #119, #127, #128:** the new design had fixed them. They
  got tests.

## Alternatives considered

- Persisting paused TanStack mutations: the query cache expires after a day and
  is dropped with app updates, so exercises could still be lost.
- Rewriting stored names in lower case: a migration of user data for a display
  problem.

## Changes

Sheets (Back button, keyboard, status bar), forms (discard prompt, number
fields, scrolling), settings and birthday fields, status bar icons, streak
refresh, and accessibility labels.

## Consequences

- An old name in unusual capitals, such as "barbell ROW", is not found once its
  remembered name is deleted.
- PR #150 refuses changes made offline. Once both are merged, the log exercise
  mutation needs its `WAITS_FOR_CONNECTION` meta, or it never reaches the outbox.
- iOS fixes were tested in code only. The Android ones were checked on an
  emulator.
