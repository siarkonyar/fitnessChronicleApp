# Use the system's native tab bar

- Date: 2026-12-24
- Status: Accepted
- Related: #95

## Context

Issue #95 asks for a tab bar in iOS 26 Liquid Glass and, on Android, in current Material 3. The old bar was drawn in JavaScript, so it could copy the look of a system bar but not its behaviour.

## Decision

Use Expo Router's `NativeTabs`. The system draws the bar and its glass, and picks legible colours on iOS. Android gets the app's colours, with the selected label in the text colour because small orange text fails contrast. Home keeps the brand logo as its icon.

`activityEnabled` is on. Native tabs mount every tab at launch, and Activity keeps hidden tabs from fetching, showing alerts, or announcing "Loading" before they are opened.

## Alternatives considered

- JavaScript tabs with glass from `expo-glass-effect`: does not get the system's behaviour, and does nothing for Android.
- Glass on content cards or headers too: Apple reserves glass for the navigation layer, and the issue asks for the tab bar.
- An SF Symbol house in place of the logo: loses the brand.

## Changes

- `app/(tabs)/_layout.tsx`: `NativeTabs` with visible labels. The iOS haptic is kept through `tabPress`.
- Home, Calendar, and Profile scroll under the bar with automatic content insets.
- AI coach: the composer rests above the bar, and directly above the keyboard when it is open.
- Removed `HapticTab`, `TabBarBackground`, and the unused `ParallaxScrollView`.

## Consequences

- JavaScript can no longer measure the bar or draw behind it.
- Effects in a tab run again each time it is opened, not only once.
- Android has not been run on a device or emulator, because this Mac has no Android SDK.
