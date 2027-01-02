# Bring back the glass widget, with plain emojis on labelled days

- Date: 2027-01-02
- Status: Superseded by 2027-01-02-glass-widget-label-boxes.md
- Related: issue #93; replaces 2027-01-02-github-style-training-widget.md

## Context

After seeing the widget drawn like GitHub's graph, the user asked to take that change back and keep only its labelled days without a box.

## Decision

- The glass look of 2027-01-02-glass-training-widget.md is back, for the reasons given there.
- A labelled day shows only its emoji, in the larger size that came with removing the box.

## Alternatives considered

- GitHub's flat squares: tried, and taken back by the user.

## Changes

- `widgets/`, and `plugins/android/withWidgetGlass.js` again.

## Consequences

- A labelled day does not show whether an exercise was logged on it.
- An Android build made without the glass drawables needs a new native build.
- The iOS widget has not been compiled or seen yet.
