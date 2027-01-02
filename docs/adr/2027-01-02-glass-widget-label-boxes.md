# Put the boxes behind the widget's labels back

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; replaces 2027-01-02-glass-widget-plain-labels.md

## Context

The user saw the glass widget with plain emojis on labelled days and found that it does not look good.

## Decision

- Every day has its glass square again, with the label's emoji on top: orange for a day with an exercise, faint for any other. This is the widget of 2027-01-02-glass-training-widget.md, unchanged.

## Alternatives considered

- Plain emojis without a box, on glass and on GitHub's flat grid: both tried and taken back by the user.

## Changes

- `widgets/`.

## Consequences

- A labelled day shows again whether an exercise was logged on it.
- The iOS widget has not been compiled or seen yet.
