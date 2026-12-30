# Use the system's segmented control for the unit switch on iOS

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-30-implement-confirmed-designs.md

## Context

The Kg / Lbs switch of the exercise form looked plain next to the Liquid Glass tab bar. The user asked for a Liquid Glass switch.

## Decision

On iOS the switch is the segmented control of `@expo/ui`, which the system draws in Liquid Glass on iOS 26. As with the tab bar, the system owns the look.

The old pill stays as `UnitPill` for Android, for skeletons, and for iOS builds made before the module was added, so those keep working.

## Alternatives considered

- `@react-native-segmented-control/segmented-control`: the same control, but from outside Expo.
- Drawing glass with `expo-blur`: only an imitation, without the system's movement.

## Changes

- `UnitToggle` picks between `GlassUnitSwitch` and `UnitPill`. Log and Edit exercise share it.
- `@expo/ui` is added, and excluded from Android autolinking, where nothing uses it.

## Consequences

- iOS needs a new native build before the switch appears. It was not checked on a device.
- The offline log page keeps its older switch, like the rest of that page.
