# Generate Expo's types in App CI before typechecking

- Date: 2026-12-24
- Status: Accepted
- Related: pull request #98

## Context

App CI failed on the Expo SDK 58 branch with TS2882 on `import "../global.css"`, while the same typecheck passed locally. TypeScript 6 checks side-effect imports by default, and the `*.css` declaration comes from Expo's types through `expo-env.d.ts`, which Expo generates and Git ignores.

## Decision

Run `npx expo customize tsconfig.json` before `tsc` in App CI, so CI checks the code with the same generated types as a development machine.

## Alternatives considered

- Commit a `declare module "*.css"` file: fixes only this error and leaves CI without Expo's other types.
- Commit `expo-env.d.ts`: Expo says to keep it ignored.
- Turn off `noUncheckedSideEffectImports`: hides real import mistakes.

## Changes

- `.github/workflows/app-tests.yml`: new "Generate Expo types" step before the typecheck.

## Consequences

CI also gets Expo Router's typed routes, so it can report invalid route links. A fresh clone still needs this command or a started dev server before `npx tsc --noEmit` passes.
