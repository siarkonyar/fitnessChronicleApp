# Show a placeholder on the empty labels card instead of an open form

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-30-implement-confirmed-designs.md

## Context

With no labels, the labels card on Profile opened the form for a new label by itself. The user did not want a draft they had not asked for.

## Decision

The card shows the earlier "No labels yet" placeholder, and the form opens only from "Add label". That is now the secondary `Button`, like "Create Program" in the card below it.

The Choose label sheet still opens on the form when there are no labels, because the request was about the card.

## Alternatives considered

None discussed.

## Changes

- `EmptyList` is the shared placeholder of the labels and programs cards.
- `useLabelEditing` opens the form by itself only with `opensWhenEmpty`, which the sheet sets.
- `LabelList` takes `emptyState` and `addControl`. If the labels cannot be read, no placeholder is shown, because there may be some.

## Consequences

- A page no longer has a form that opens unasked, so the special cases for focus and scrolling are gone.
