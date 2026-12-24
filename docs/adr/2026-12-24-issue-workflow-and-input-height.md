# Start issue work from the latest version and use the standard input line height

- Date: 2026-12-24
- Status: Accepted
- Related: #90

## Context

The previous instructions kept agents on the current branch.
Issue #90 reports clipped digits and placeholder text on iOS.
The set inputs used a 24 px line height for a 24 px font.

## Decision

Create issue branches from the highest remote version. Check the target again after user confirmation.
Use the standard 32 px line height for set inputs to give the text more space.

## Alternatives considered

The requested `gh pr <version>` command has no matching shortcut.
The repository provides `git pr <version>` for this operation.

## Changes

Updated AGENTS.md and removed three line height overrides from AddSetCard.

## Consequences

The issue branch can target a newer version at review time.
Check the digits during editing and the placeholder after reopening Log Exercise on iOS.
