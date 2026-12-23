# Record every decision in docs/adr without loading it by default

- Date: 2026-12-23
- Status: Accepted

## Context

Decisions were spread across MemPalace (local to one machine), `AGENTS.md`, commit messages, and Git-ignored plans. The user wants every decision and change remembered, without agents spending context on that history in each session.

## Decision

Write one short record per task in `docs/adr/`, committed with the work. Agents write records but open one only when they need a specific past decision. MemPalace keeps a short pointer to each record, so its usual search can lead to a single file.

File names start with the date instead of a running number, because parallel branches would pick the same number. There is no index file: it would grow with every task and cause merge conflicts, and file names are searchable.

## Alternatives considered

- Records only for decisions that are hard to reverse: rejected, because the user wants everything recorded.
- MemPalace alone: rejected, because it is not versioned or backed up with the code.

## Changes

- `AGENTS.md`: added the "Decision records (ADRs)" section.
- `.gitignore`: `docs/adr/` is now tracked; the rest of `docs/` stays ignored.
- `docs/adr/`: added the template and this record.

## Consequences

Each task costs one extra short file. Decisions made before this date are not backfilled.
