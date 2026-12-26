# Build Android with Kotlin 2.4.20

- Date: 2026-12-26
- Status: Accepted

## Context

The Android build failed after the move to React Native Firebase 27. It brings in `firebase-auth` 25.0.0, which carries Kotlin 2.4 metadata, but Expo 58 builds with Kotlin 2.2.10 by default, which cannot read it. A temporary pin to Firebase BoM 34.19.0 in the generated `android/` directory hid the problem until the next prebuild.

## Decision

Set `android.kotlinVersion` to `2.4.20` through `expo-build-properties` in `app.config.js`. Expo supports this setting, and it survives `prebuild --clean`. Version 2.4.20 meets React Native Firebase's 2.4.0 minimum, supports the project's Gradle and Android Gradle Plugin versions, and has matching Expo compiler plugins.

## Alternatives considered

- Pin Firebase BoM 34.19.0: not a supported combination, and it holds Firebase back.
- Kotlin 2.3.21: below React Native Firebase's minimum.
- Kotlin 2.4.21: Expo does not publish its compiler plugins for it.
- Expo 59: still in beta, and it defaults to Kotlin 2.3.21.
- React Native Firebase 26: undoes the iOS setup for Firebase 13.

## Changes

- `app.config.js` sets the Kotlin version for Android. iOS is unaffected.

## Consequences

- No manual edits to generated Gradle files are needed.
- Before changing the Kotlin version, check that Expo publishes its compiler plugins for the new one.
- A debug build was tested on an emulator with the Firebase emulators. Release, EAS, and iOS builds were not tested.
