# Add an Android userflow in light and dark mode

- Date: 2026-12-30
- Status: Accepted
- Related: 2026-12-28-keep-userflow-diagram-in-docs.md

## Context

The userflow covered only iOS, before the confirmed designs, and showed dark mode for a few screens. The new designs had not been checked on a device. Every feature was therefore used on an Android emulator in both modes, and the findings were checked again by a second reviewer.

## Decision

Add the Android userflow beside the iOS one. `userflow-android.html` holds the map and 204 screens, each in light and dark, with one switch for the whole page. `userflow-android-map-light.png` and `userflow-android-map-dark.png` are the map as images.

- The app already installed on the emulator was used, because its native code matched the branch.
- The name, photo and email address of the emulator's Google account are masked.
- Problems are written under the screens that show them. None were fixed in this task.

## Alternatives considered

- One page for each mode: rejected, because a switch makes the same screen easy to compare.
- Reducing the map images to 256 colours: rejected, because the label icons lost their colours.

## Changes

- Three files in `docs/userflow/`.

## Consequences

- The confirmed problems with the highest impact are:
  - Android Back does not close a sheet, and leaves the page or the app.
  - The keyboard covers the New label form in the label sheet.
  - Saving a log or messaging the coach without a connection waits without a message, and the log is lost if the app closes.
  - Logs from the offline page are never synced.
  - The header of the offline log page covers the name field.
- The iOS userflow still shows the old designs.
- The files add about 25 MB to the Git history.
