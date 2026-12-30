# Refuse saves at once while the phone is offline

- Date: 2026-12-30
- Status: Accepted
- Related: #142, #146

## Context

Without a connection, TanStack Query paused every save without an error, so buttons stayed on "Logging..." and the coach on "Sending your message". Firestore's `firestore/unavailable` code was also not recognised as a connection problem.

## Decision

One guard in the query client's mutation cache fails a save before anything is sent. The user sees a "You're Offline" alert and keeps what they entered, and nothing can be saved twice when the connection returns. Saves the app starts by itself (the weekly streak check and moving to the next program day) still wait silently, because nobody is waiting for them.

The alert for a failed save has only an OK button. The older alert offers the offline page and a reload, and both would lose the entered data. Failed reads keep the older alert.

## Alternatives considered

- Keep the save paused and show a message: the save would exist only in memory and be lost when the app closes (#147).
- `networkMode: "always"`: Firestore queues the write and does not answer until the phone is back online, so the button would still wait.
- Check the connection in every screen: easy to forget in new screens.

## Changes

- `lib/offlineMutations.ts` has the guard, and `lib/connectivity.ts` one shared rule for being online. Wi-Fi without internet now counts as offline for TanStack Query too.
- `useServerErrorHandler` reads both spellings of `unavailable`. `firestore/failed-precondition` stays unhandled: it means a missing index.
- A coach message that gets no answer returns to the text field, and earlier messages stay.
- Settings and onboarding show the offline alert, and an exercise name that could not be deleted appears again.

## Consequences

An exercise cannot be logged offline from the normal page; the user has to save it again once online. Saving it on the phone remains open in #147.
