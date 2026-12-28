# Keep the userflow diagram in docs

- Date: 2026-12-28
- Status: Accepted

## Context

The iOS app at v1.1.1 was walked through on a simulator, screen by screen, to draw a userflow diagram from real screenshots. The result was outside the repository, in storage that can disappear with the chat that made it.

## Decision

Keep the finished diagram in `docs/userflow/`: `userflow.html` holds the map and all 157 screenshots, and `userflow-map.png` is the map as one image.

## Alternatives considered

- Commit the original screenshots too: rejected, because they are 62 MB and the HTML file already contains smaller copies.
- Leave the diagram outside the repository: rejected, because it could be lost.

## Changes

- Added the two files, and an exception for `docs/userflow/` in `.gitignore`, which ignores the rest of `docs/`.

## Consequences

- The diagram shows v1.1.1 and does not update itself. It needs a new walkthrough when screens change.
- Each new version adds about 7 MB to the Git history.
