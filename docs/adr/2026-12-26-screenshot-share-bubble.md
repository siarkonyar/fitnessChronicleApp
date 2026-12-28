# Point to the share button after a screenshot

- Date: 2026-12-26
- Status: Accepted
- Related: #107

## Context

Users take screenshots of their workout on Home and Calendar and may not know the app can share it as a card. The issue asks for a chat-like bubble on top of the share button, only when there is something to share and the button is visible.

## Decision

- Detect screenshots with `expo-screen-capture`, Expo's own module for this.
- Listen on iOS and on Android 14 and newer only, where no permission is needed. Older Android versions show no bubble.
- "Visible" means on screen: the button is fully inside the scroll view, its screen is in front, and no bottom sheet or delete confirmation covers it.
- The bubble is part of the page, so it scrolls with the button and blocks nothing. It is measured before it is shown: above the button if it fits, else below, else not at all. It opens the share sheet when tapped, and leaves on scroll or after 8 seconds.
- Screenshots in the first second after a page opens are ignored. Android reports them late, so they may show the previous page.
- Screen readers skip the bubble and hear an announcement about the button instead. Android gives a view outside its parent wrong bounds.

## Alternatives considered

- Asking for photo access on Android 13 and older: Google Play restricts that permission, and the prompt is out of proportion to a hint.
- Showing the bubble in a `Modal`: it would take the first touch anywhere on the page and would not follow the button.

## Changes

- `ShareWorkoutButton` and `ShareBubble` replace the plain share button on Home and Calendar.
- `lib/screenshots.ts`, `lib/pageCover.ts`, `lib/bubblePlacement.ts`, and `hooks/useDragSignal.ts` hold the detection and the rules.
- `app.config.js` blocks `READ_MEDIA_IMAGES`, which the module would add on Android 13.
- Developer Tools has a button that simulates a screenshot.

## Consequences

Development and store apps need a new native build, because the module contains native code. JavaScript from this change does not run in an older build.
