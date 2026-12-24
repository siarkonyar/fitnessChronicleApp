# Hold the native splash until the first screen is drawn

- Date: 2026-12-24
- Status: Accepted
- Related: issue #91

## Context

A tester saw a black screen for 5-10 seconds before sign-in. Recordings of a Release build in the iOS simulator showed two blank periods on every signed-out launch: about 0.2 s while fonts and auth rendered nothing, and 0.2-0.95 s after a second, animated logo had faded out. The full 5-10 seconds was not reproduced. The streak loop fixed earlier the same day could freeze a signed-out launch and may explain the rest, if the tester's build had it.

## Decision

The native splash stays up until the destination is drawn. Sign-in hides it when its background has loaded or failed; `useSplashHandoff` hides it for every other screen. It never stays longer than 8 seconds.

The start screen redirects as soon as it knows the destination. For a signed-in user it waits at most 3 seconds for the profile, then opens the app, as it already did after a failed read.

## Alternatives considered

- Keep the animated logo and fade it later: still two logos with a gap between them, and an added wait.

## Changes

- `lib/splashScreen.ts`, `hooks/useSplashHandoff.ts`, `lib/startRoute.ts`: new, with tests.
- `app/index.tsx`: no fixed 2.5 s wait and no fade.
- `app/_layout.tsx`: holds the splash, and renders without custom fonts if they fail to load.
- Sign-in background: 2.5 MB PNG to 146 KB JPEG at the same size.

## Consequences

- Signed-out launch to sign-in, four simulator launches each: 4.7-5.7 s before, 0.9-1.5 s after, with no blank period.
- A slow profile read can let someone with an unfinished profile into the app. The next launch asks again.
- The native splash is white in dark mode too, as before.
- Signed-in launches, Android and physical devices were not measured.
