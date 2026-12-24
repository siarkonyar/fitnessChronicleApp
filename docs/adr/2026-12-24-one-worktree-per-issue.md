# Give each GitHub issue its own worktree

- Date: 2026-12-24
- Status: Accepted

## Context

The user sometimes asks two threads to work on different issues at once. Both used the main checkout, so when one thread switched to its issue branch, the other thread's uncommitted changes ended up on that branch. This happened with issues #91 and #96.

## Decision

Every issue gets a worktree at `.claude/worktrees/issue-<number>`, with a branch that starts from the latest version branch. Threads work in parallel and open separate pull requests; the user merges them.

The worktree is created with `git worktree add --force`, because Git otherwise refuses to check out one version branch twice, and `git issue` needs the version branch to be active. Threads no longer pull the version branch: `git issue` branches from GitHub's copy.

## Alternatives considered

None discussed.

## Changes

- `AGENTS.md`: the "Work on a GitHub issue" steps.

## Consequences

- Threads cannot change each other's files or branches.
- Each worktree needs its own dependencies, ignored local files, and native build.
- Metro and the emulators still use fixed ports, so only one thread can run them at a time.
