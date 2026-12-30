# Remove the separate offline page

- Date: 2026-12-30
- Status: Accepted
- Related: #147, `2026-12-30-fix-open-bugs.md`

## Context

Since #147 the normal log page works without a connection. The older offline
page was still offered in the "You're Offline" alert, and what was logged there
was never sent online. Siar asked to remove it completely.

## Decision

Delete the page, every way to it, and the code only it used. Nothing is done
about its old queue: Siar confirmed that users could never reach the page.

## Alternatives considered

- Connecting the old queue and keeping the page: two ways to do the same thing.
- Moving logs from the old queue to the outbox: written, then removed, because
  no user has any.
- A separate issue: Siar wanted it on the `fix/open-bugs` branch.

## Changes

The offline alert now has "OK" and "Retry". Removed: `app/offline/`, its
Developer Tools entry, `AddSetCard`, `MeasurementToggle`,
`syncOfflineExercises`, and the queue in `lib/offlineStorage.ts`.

## Consequences

- Anything a developer logged on the old page stays unsent on that phone.
- With #150, a failed save shows only "OK"; a failed read shows "OK" and "Retry".
