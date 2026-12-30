# Fill an emulator account with made-up training from a script

- Date: 2026-12-30
- Status: Accepted

## Context

The emulator's test account was almost empty, so most screens could not be tried with real-looking content. The user asked for labels, programs and exercise logs in a push / pull / legs split.

## Decision

`npm --prefix functions run seed:training` writes them through the Admin SDK, next to `seed:plan`. A script can be repeated when the data gets old or is lost, unlike a single import. By default it fills the "Test sign-in" account.

Its document ids start with `seed-`, so running it again replaces only its own data. Today is left without logs, to try logging. The data is the same on every run, apart from the dates.

## Alternatives considered

None discussed.

## Changes

- `seedEmulatorTraining.ts` writes the data, and `pplSplit.ts` holds the training itself.
- `emulatorProject.ts` holds what both seed scripts share.

## Consequences

- The script writes the documents itself, so it must follow changes to the shapes in `types/types.ts`.
- It overwrites the account's streak and followed program.
