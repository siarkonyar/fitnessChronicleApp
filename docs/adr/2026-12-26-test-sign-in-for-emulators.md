# Add a test sign-in button for the Firebase emulators

- Date: 2026-12-26
- Status: Accepted

## Context

`npm run dev:emu` replaces Firebase with local emulators, but the Google button still opens Google's real sign-in. It rejects a local Android build with `DEVELOPER_ERROR`, because the build's signing key is not registered in Firebase. Agents also cannot sign in with a real Google account.

## Decision

The sign-in screen shows a "Test sign-in" button while the app uses the emulators. It passes the Auth emulator an unsigned Google token for one fixed, made-up account. `isUsingEmulators` controls both the button and the function behind it, and is always false in release builds. The button reports no analytics event, because analytics has no emulator.

## Alternatives considered

- Register the development signing key in the live Firebase project. Not needed for testing, and it changes the live project. It remains the way to make the real Google button work in local Android builds.

## Changes

- `lib/firebase/testSignIn.ts`: the test account and its sign-in.
- `components/auth/AuthButtons.tsx`: the button.
- `AGENTS.md`: development uses `dev:emu` and the test sign-in.

## Consequences

Anyone can sign in locally without a Google account or a rebuild. The Google and Apple sign-in screens still need a correctly registered build to test.
