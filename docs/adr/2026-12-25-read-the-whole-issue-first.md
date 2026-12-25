# Read the whole GitHub issue before working on it

- Date: 2026-12-25
- Status: Accepted
- Related: 2026-12-24-one-worktree-per-issue.md

## Context

The user explains what they mean in an issue's description and comments, but agents could start from the title alone. The workflow only said "Read the issue". Titles are written as branch names, so they carry little detail.

## Decision

Step 1 of the issue workflow now requires reading the description and every comment, basing the work on them, and telling the user what the issue asks for before editing code. Agents ask when the issue is empty or leaves an important choice open.

The step names `gh issue view <number> --json title,body,labels,comments`, because it returns everything at once. When an agent runs `gh issue view --comments`, the output has the comments but not the description. Issues #95 and #97 have an empty description and one comment.

## Alternatives considered

None discussed.

## Changes

- `AGENTS.md`: expanded step 1 of "Work on a GitHub issue".

## Consequences

Work follows the user's explanation instead of a guess from the title. Agents spend a little more time before starting, and may ask a question first when an issue has no details.
