# Open rarely shown screens from a development-only Developer Tools screen

- Date: 2026-12-23
- Status: Accepted

## Context

Some screens appear once or only in certain situations, such as onboarding, sign-in, and the offline home. Checking them during development meant recreating the situation each time.

## Decision

Settings has a Developer Tools row in development builds. It opens a list of these screens. Onboarding and sign-in open in a preview mode that saves nothing and does not redirect, because `npm start` uses live Firebase and a normal submit would overwrite the developer's real profile.

The row, the route, and the preview parameter all check `__DEV__`. Every new screen of this kind must be added to the list; `AGENTS.md` holds the rule.

## Alternatives considered

- Open the real screens without a preview mode: less code, but onboarding would overwrite live data and sign-in would redirect at once.
- Reset the profile so onboarding appears naturally: tests the whole flow, but wipes real data each time.

## Changes

- Added the `devTools` route, `useIsDevPreview`, and `ClosePreviewButton`.
- Onboarding, sign-in, and the sign-in buttons support previews.
- Added the rule and route to `AGENTS.md`.

## Consequences

New one-time screens need an entry, and a preview mode if they have side effects. The offline home is the real screen, so exercises logged there join the device's offline queue.
