# Label issues only when they are for one platform

- Date: 2026-12-23
- Status: Accepted

## Context

Issues on the Hercule board did not say whether they apply to iOS, Android, or both. The user asked for this classification, with both as the default when no platform is given.

## Decision

Use two GitHub labels, `ios` and `android`. An issue gets one only when the user names that platform; an issue with neither applies to both. Labels already appear on the project board, so no board changes are needed.

## Alternatives considered

- A `both` label: not needed, because having no platform label already means both.
- A Platform field on the project board: it would be visible only on the board, not on the issue itself.

## Changes

- Created the `ios` and `android` labels on GitHub.
- Added the platform rule to the GitHub issues section of `AGENTS.md`.

## Consequences

Existing issues need no changes and count as both. An issue whose platform was never considered looks the same as one confirmed for both.
