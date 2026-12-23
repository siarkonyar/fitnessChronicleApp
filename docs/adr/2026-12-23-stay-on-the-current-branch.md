# Agents stay on the current branch unless told otherwise

- Date: 2026-12-23
- Status: Accepted

## Context

`AGENTS.md` told agents to create a branch for each change. An agent did so for the Developer Tools screen, and the user wanted the work on the branch already checked out.

## Decision

Agents work and commit on the current branch. They create or switch branches only when the user asks, so the user decides how work is grouped.

## Alternatives considered

None discussed.

## Changes

- Replaced the branch-per-change rule in `AGENTS.md`. Changes still reach `main` and version branches through pull requests.

## Consequences

One branch can hold unrelated changes, so its pull request may cover more than its name suggests.
