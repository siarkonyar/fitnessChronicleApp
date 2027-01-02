# Give the training days widget a glass look

- Date: 2027-01-02
- Status: Superseded by 2027-01-02-github-style-training-widget.md
- Related: issue #93; changes only the look decided in 2026-12-31-training-days-widget.md

## Context

The user asked for a better widget design, with the clean look of Liquid Glass on iOS as the reference.

## Decision

- The squares are rounder and look like glass: light falls on their top, and a thin bright rim runs around them. A day without an exercise is a faint, see-through square, so that the orange days stand out.
- On iOS the panel is a soft opaque gradient. WidgetKit gives a full-colour widget no view of the wallpaper. When the Home Screen uses clear or tinted icons, iOS replaces the panel with its own Liquid Glass.
- On Android the panel lets the wallpaper show through. Android cannot blur what is behind a widget, so the panel stays mostly opaque to keep the grid readable.
- What earlier feedback settled stays: the grid fills the widget, today has no mark, and trained days have the `highlight` colour.

## Alternatives considered

- SwiftUI's `glassEffect` on every square: up to 105 glass layers in one widget, and nothing behind them to refract.
- Only flat translucent boxes on Android: a box cannot draw a gradient or a bright rim.

## Changes

- `widgets/`, and `plugins/android/withWidgetGlass.js`, which writes the white light and rim as Android drawables. Colours still come from `widgets/types.ts`.

## Consequences

- Android needs a new native build for the drawables.
- The iOS widget has not been compiled or seen yet.
