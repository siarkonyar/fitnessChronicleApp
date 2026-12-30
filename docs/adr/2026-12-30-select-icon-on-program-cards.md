# Add a select icon to the program cards of the Choose program sheet

- Date: 2026-12-30
- Status: Accepted

## Context

In the Choose program sheet a program was chosen with a tap on its name, which
nothing on the card showed. Siar reported that users cannot select a program
and asked for a small select icon next to the edit icon.

## Decision

A card that can be chosen has a select icon beside the pencil: an empty circle,
or a circle with a check for the followed program. A tap on the name still
chooses the program too.

## Alternatives considered

None discussed.

## Changes

- `IconButton` has the icons `select` and `selected`; `ProgramCard` shows them
  when it gets `onChoose`, so Profile and Home have no select icon.

## Consequences

Long program names have 44 points less room in the sheet and wrap sooner.
