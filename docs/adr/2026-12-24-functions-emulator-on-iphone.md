# Patch React Native Firebase so an iPhone can call the Functions emulator

- Date: 2026-12-24
- Status: Accepted
- Related: issue #96

## Context

Under `npm run dev:emu` on a physical iPhone, every signed-in callable failed before leaving the phone. Since 12.19.0 the Firebase iOS SDK refuses to send tokens over HTTP to a host other than localhost, and the emulators are reached through the Mac's LAN address. The SDK's opt-out, `Functions.allowInsecureTokenAttachment`, exists only in debug builds and React Native Firebase 27.2.0 does not expose it.

## Decision

Set the opt-out inside React Native Firebase's `createFunctions`, right after its `useEmulator` call and inside `#if DEBUG`. A config plugin adds a Podfile step that applies this patch on every `pod install`.

There, the setting always reaches the `Functions` instance that makes the call, and it stays off when the debug app uses the live backend.

## Alternatives considered

- Set it from the AppDelegate, as the issue suggested. The app target links only `FirebaseCore`, and React Native Firebase documents that each dynamic framework keeps a private copy of the SDK. The setting could reach a different copy than the one used. It would also apply without an emulator and repeat the region name.

## Changes

- `plugins/ios/withFunctionsEmulatorTokens.js` adds the Podfile step; `patchFunctionsEmulatorTokens.js` patches the Swift file. Both have unit tests.
- `app.config.js` registers the plugin. `AGENTS.md` and `README.md` describe it.

## Consequences

- The dev app must be rebuilt once after `npx expo prebuild -p ios`.
- The patch edits a file in `node_modules`. `npm ci` removes it and the next `pod install` restores it.
- A unit test fails if a React Native Firebase upgrade changes the patched line. On `pod install` a failed patch only warns, so it cannot block a release build.
- Remove the plugin if React Native Firebase exposes the setting.
