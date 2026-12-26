# Reuse the installed development app instead of rebuilding it

- Date: 2026-12-26
- Status: Accepted

## Context

Agents test and review changes on an emulator or simulator. Rebuilding and reinstalling the app each time is slow, and old builds take up space. Most changes are JavaScript, which Metro delivers to the installed development app.

## Decision

Agents use the installed app and rebuild only when it is missing or its native code is out of date. `AGENTS.md` lists the changes that need a rebuild. A rebuild installs over the old app, which leaves one copy and keeps the sign-in. Agents uninstall first only when the install fails, and remove the old app when its identifier changed.

Agents regenerate the native directory before a rebuild, because `expo run` skips that step when the directory exists.

Builds do not run beside an emulator on a 16 GB computer. On 2026-12-26, a Gradle build next to the Android emulator used all the memory, and the system killed the emulator. The same build with two workers and no emulator peaked at about 4 GB.

## Alternatives considered

- Compare `@expo/fingerprint` hashes to detect native changes. Rejected: the hash includes the generated `android/` directory, so it depends on more than the committed source.
- Uninstall the old app before every install. Rejected: it deletes the sign-in and local data, and installing over the app already replaces the old build.

## Changes

- `AGENTS.md`: added "Reuse the installed app", pointed the worktree step to it, and replaced "reinstall" with signing out and clearing the app's data when switching Firebase hosts.

## Consequences

Testing starts faster and uses less disk space. Agents must recognize native changes; a missed one usually shows up as a missing native module.
