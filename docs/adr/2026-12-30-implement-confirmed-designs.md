# Build the confirmed designs from shared parts, with a few departures

- Date: 2026-12-30
- Status: Accepted

## Context

A set of designs for the tabs, exercise cards, log and edit pages, labels and programs was confirmed. The instructions were to apply only those, with the colours in `constants/Colors.ts` and the current fonts, and to leave everything else alone.

## Decision

The designs are built from shared parts, which `AGENTS.md` describes. Where a design was silent or did not fit the app:

- **Colour:** the design's grey uses `mutedText`, a little lighter, because no colour may be added. Rows on a card use the paper colour, because card on card would not show. The program sheet's head is always orange; the dark one was not among the confirmed designs.
- **Offline log page:** it keeps its old layout, because no confirmed design covers it. It now looks older than the online page.
- **Deleting a program:** moved to the Edit program header. The confirmed card has no delete button, and losing the feature would be worse than one more tap.
- **Alerts:** "Replace your sets?" and "Delete Day" stay, though not drawn, because they protect typed work.
- **Followed program:** tapping it only closes the sheet. Choosing it again used to reset the user to day 1.
- **Rest day:** the label and exercises stay in the open form, so the switch can be undone. The saved shape is still `{ isRestDay: true }`.
- **Exercise names:** every form accepts 3 to 100 characters, the limits of the read schema. A name outside them was saved, and then made loading its whole day fail.
- **Program notes:** Home shows the coach's notes, so editing an exercise keeps them although the form does not show them. A rename drops them, because they are about the old exercise.
- **Glass header:** the insets are set by hand, because `scrollTo` ignores the automatic ones. The height is measured, because Android 14 scales large text less.

## Alternatives considered

- Automatic insets and a calculated header height: rejected for the reasons above.
- `textTransform` for exercise names: iOS then changes the stored text, so names get title case for display only.

## Changes

- New headers on the four tabs; new exercise cards, set editor, label sheet, program cards, program form and sheets.
- Edit, delete and cancel are bare icons. Share and Send keep the filled circle, as drawn.

## Consequences

- Android 11 and older get an almost opaque header without blur. The blur strength on newer versions is an estimate.
- Nothing was checked on a device or simulator yet. `docs/userflow/` still shows the old screens.
