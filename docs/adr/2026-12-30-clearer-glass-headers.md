# Make the glass tab headers clearer than the design

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-30-implement-confirmed-designs.md

## Context

The tab headers followed the confirmed frosted glass design, but the user found them not transparent enough.

## Decision

The page colour over the blur goes from 56% to 20% in light mode and from 58% to 22% in dark mode. The blur goes from about 20 to about 12 points, so shapes behind the header stay visible. Some of both stays, to keep the orange title readable over content.

## Alternatives considered

None discussed.

## Changes

- The fill and blur constants in `GlassHeader`, for all four tabs on iOS and Android.

## Consequences

- The values are estimates, not checked on a device. `FILL_ALPHA` decides most of the transparency.
- Android 11 and older keep the almost opaque header, because they have no blur.
