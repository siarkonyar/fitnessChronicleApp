# Make the sign-in screen readable, with only real buttons looking like buttons

- Date: 2026-12-25
- Status: Accepted
- Related: issue #92

## Context

A tester tapped the "Workout logging" and "Daily labels" pills, which were static text. The user then also asked for a more readable page and aligned sign-in buttons, without a full redesign. The page sits on a darkened photo in both themes, but it used the light theme's near-black text in light mode.

## Decision

- Remove the pills. The tagline already says the same thing.
- Use the dark palette and a light status bar in both themes, because the photo is always dark.
- Give the Apple and Google buttons the same full width, height, and white fill, with their icons in one column. Neither provider stands out more than the other.
- Put the name and tagline above the barbell in the photo, and the buttons at the bottom, within reach of the thumb.
- Say the legal text once, with links, instead of twice.

## Alternatives considered

- Show the features as plain text: it would repeat the tagline.
- Restyle the pills: the issue's least preferred option, since they could still look tappable.

## Changes

- `components/auth/AuthPage.tsx`: new layout in a scroll view, so large text and small screens can still reach everything. The two decorative circles are gone.
- `components/auth/AuthButtons.tsx`: one shared button component, announced as a button by screen readers.
- `app/signin.tsx`: light status bar.
- Tests for the buttons, the removed pills, and the text colour in light mode.

## Consequences

The page looks the same in light and dark mode. If the photo is ever replaced by a bright one, the text colour has to be reconsidered.
