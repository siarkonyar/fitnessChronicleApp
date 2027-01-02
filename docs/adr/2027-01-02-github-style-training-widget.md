# Draw the training days widget like GitHub's graph

- Date: 2027-01-02
- Status: Superseded by 2027-01-02-glass-widget-plain-labels.md
- Related: issue #93; replaces 2027-01-02-glass-training-widget.md

## Context

After seeing the glass look, the user asked for a widget that looks like GitHub's, and for labelled days without a box behind the emoji.

## Decision

- Flat squares with small round corners and clear gaps, on a plain `cardBackground` panel. Days without an exercise are `inputBackground`, trained days are `highlight`.
- A labelled day shows only its emoji, larger than before, whether or not it has an exercise.

## Alternatives considered

- Shades of orange by the amount of training, as GitHub does by contributions: not done, because the widget gets only whether a day has an exercise.

## Changes

- `widgets/`. Removed `plugins/android/withWidgetGlass.js` and its drawables.

## Consequences

- A labelled day no longer shows whether an exercise was logged on it.
- No native build is needed for this change.
- The iOS widget has not been compiled or seen yet.
