# Remove the separate offline page

- Date: 2026-12-30
- Status: Accepted
- Related: #147, `2026-12-30-fix-open-bugs.md`

## Context

Since #147 the normal log page works without a connection. The older offline
page was still offered in the "You're Offline" alert, and what was logged there
was never sent online. Siar asked to remove it completely.

## Decision

- Delete the page, every way to it, and the code only it used.
- Logs it left on the phone move to the outbox of the account that is signed in
  and are sent from there. They keep their ID, so a repeat cannot double them.

## Alternatives considered

- Connecting the old queue and keeping the page: two ways to do the same thing.
- A separate issue: Siar wanted it on the `fix/open-bugs` branch.

## Changes

The offline alert now has "OK" and "Retry". Removed: `app/offline/`, its
Developer Tools entry, `AddSetCard`, `MeasurementToggle`,
`syncOfflineExercises`, and the queue in `lib/offlineStorage.ts`.

## Consequences

- The old queue did not record an account, so its logs go to whoever is signed
  in at the first start after the update.
- PR #150 edits the same alert and will conflict with this change.
