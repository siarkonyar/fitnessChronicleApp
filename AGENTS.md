# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, and others) when working with code in this repository. `CLAUDE.md` only imports this file, so edit this one.

## Language — English in the project, Turkish allowed in conversation

- Agents may talk to the user in Turkish: chat replies, plans, and explanations given in the conversation can be in Turkish when the user writes in Turkish.
- Everything that lands in the project stays English only: code comments, documentation, identifiers, UI copy, error messages, logs, prompts, test descriptions, fixtures, commit messages, PR text, and MemPalace drawers.
- Translate any Turkish prose encountered in files you edit into English.
- Apply the English-only rule across the whole repository, including Markdown guidance and task-specific skill output.

## Guidance and source of truth

- Keep project-wide rules in `AGENTS.md`; keep `CLAUDE.md` as its import rather than maintaining a second copy.
- `README.md` describes the project and local setup. Keep its behavior claims aligned with the code.
- `.agents/skills/` contains reusable Firebase and Genkit skills and reference material. Use the relevant skill for its task; keep project-specific conventions here.
- Local `docs/superpowers/` and `.superpowers/sdd/` files are dated plans and execution records. Verify their claims against current code; they may describe superseded implementations.
- Inspect the current branch and working tree before editing, and preserve unrelated changes. Update this guidance when architecture or commands change.

## Project memory (MemPalace)

Decisions, findings, and open work for this project live in **MemPalace** (MCP server), wing `fitnesschronicleapp`. Rooms mirror code directories (`functions`, `app`, `lib`, `types`) plus `general`. Use it actively:

1. **At session start, pull context.** Search MemPalace for the topic of the first request and the current branch's work before answering.
2. **Look there first.** Search MemPalace before reading code or docs, and before saying something isn't recorded. Prefer curated drawers in wing `fitnesschronicleapp` over the `sessions` wing (raw transcripts, many duplicates). Drawers are point-in-time, so verify file:line claims against the current code.
3. **Write updates there as they happen.** Decisions, findings, finished to-dos, corrections: check for a duplicate first, then add a drawer or update the one that already covers it.

**RevenueCat to-do list:** drawer `drawer_fitnesschronicleapp_general_863cb973eee151f9b7885c9c`. Mention open items only when the user's question relates to one of them. When an item is done, move it to ALREADY DONE with its commit hash.

If MemPalace is unavailable, say so rather than silently skipping it, then investigate the current client's MCP registration and server health. A Claude Code plugin installation does not register the server in Codex: verify `mempalace` in `codex mcp list` and the user-level `~/.codex/config.toml`. Use the existing palace rather than initializing an empty replacement. Do not claim a memory search or update succeeded when it could not run.

When Claude Code and Codex use the same local palace concurrently, use one shared loopback hub (`mempalace serve --host 127.0.0.1 --port 8765`). Their stdio MCP connections automatically forward to a live registered hub. A direct server in another client can hold the palace's writer lock and block saves; check the owning process before restarting it. Do not bypass the single-writer protection or create a replacement palace to work around it.

## GitHub issues

Issue titles become branch names: `git issue <number>` creates the branch `<title>-#<number>`. When creating an issue, write its title as a branch name:

- Format: `<type>/<short-description>`, for example `feat/add-rest-timer` or `fix/streak-reset-on-sunday`.
- Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`.
- Write the description in lowercase kebab-case, about 2-5 words, using only letters, numbers, and hyphens.
- Leave the issue number out of the title; the alias appends it.
- Put the readable explanation and details in the issue body.

Classify every issue by platform with labels:

- Add the `ios` or `android` label only when the user says the issue is for that platform alone.
- Otherwise add neither label: an issue with no platform label applies to both platforms.
- Do not infer the platform from where a bug was seen or tested. Record that in the issue body, and ask if it looks platform-specific.

## Work on a GitHub issue

A request to work on an issue authorizes the following branch and worktree changes.

Several threads may work on different issues at the same time. Each issue therefore gets its own worktree and branch, and every branch starts from the same version branch. Work only in your issue's worktree. Do not switch branches, edit, or stash in the main checkout or in another issue's worktree; the stash list is shared by all of them.

1. Read the whole issue before anything else. Never start from the title alone: it is only a branch name, and the user explains what they mean in the description and comments.
   - Run `gh issue view <number> --json title,body,labels,comments`. Do not rely on plain `gh issue view`, which leaves out the comments, or on `--comments`, which can leave out the description.
   - Read the description and every comment. Some issues have an empty description and the full explanation in a comment. Open the images and linked issues they refer to.
   - Base the work on those details. If a later comment changes an earlier point, follow the later one.
   - Before you edit code, tell the user in a few sentences what the issue asks for. If the description and comments are empty, or leave a choice open that changes the result, ask instead of guessing.

   Then run `git worktree list`. If the issue already has a worktree, continue there.
2. Run `git fetch main`. Check the remote branches with `git ls-remote --heads main 'v*'`. Select the highest `vMAJOR.MINOR.PATCH` by numeric version. The remote name is `main`.
3. Create the worktree from the root of the main checkout:
   - If the issue already has a linked branch, run `git worktree add .claude/worktrees/issue-<number> <branch>`.
   - Otherwise run `git worktree add --force .claude/worktrees/issue-<number> <version>`, then run `git issue <number>` inside the new worktree. `--force` lets several worktrees start from one version branch. Do not pull, commit, or push on the version branch: `git issue` branches from GitHub's current copy, and pulling would move the branch under another worktree.
4. Verify the active issue branch. For a new branch, also verify that HEAD matches `main/<version>`. Stop if they differ.
5. Prepare the worktree, because ignored files are not shared. Copy `.env`, `.env.local`, `expo-env.d.ts`, `functions/.env`, and `functions/.secret.local` from the main checkout when they exist. Run `npm ci` and `npm --prefix functions ci`, or on macOS clone both `node_modules` directories with `cp -cR` when the lockfiles match. `ios/` and `android/` are also separate: run `npx expo prebuild` in the worktree only when "Reuse the installed app" calls for a native build.
6. Edit, test, and commit in the worktree. Metro and the emulators use fixed ports, so only one thread at a time can run `npm run dev:emu` or the integration tests. Never stop another thread's processes to free a port. Avoid running native builds in parallel.
7. Report the results and wait for the user to confirm that the work is complete.
8. After confirmation, check the remote versions again. Verify that the issue branch is active. Run `git pr <latest-version>` from the worktree. For example, use `git pr v1.1.1` only if it is still the latest version. This alias pushes the issue branch and runs `gh pr create`.
9. The user merges every pull request. Do not merge one, and do not merge or rebase another issue's branch into yours unless the user asks. Remove the worktree only when the user asks.

## Commits

Unless the user says otherwise, commit your work without being asked:

- Commit as you progress: one commit for each meaningful, self-contained step, not one large commit at the end.
- When the task is finished, commit whatever remains so none of your changes are left uncommitted.
- Run the checks that fit the changed files before each commit. Do not commit work you know is broken; if you have to stop there, say so.
- Use `<type>: <description>` messages that say what changed and why, with the types listed under GitHub issues.
- Stage only your own changes. Leave edits that were already in the working tree uncommitted, and mention them if they share a file with yours.
- For work without an issue, use the current branch. Do not create or switch branches or worktrees unless the user asks, even when the task is unrelated to the branch name.
- Submit changes to `main` and version branches such as `v1.1.1` through a pull request. GitHub requires both `App CI` and `Functions CI` to pass. Keep these job names unique and run both jobs on every pull request.
- For issue work, follow the confirmation step above. For other work, push or open a pull request only on request. Rewrite history only on explicit request.

## Decision records (ADRs)

`docs/adr/` is the project's history of what was decided and why. It is an archive, not context: write to it on every task, but do not read it by default.

**Writing**

- Every task that changes the project gets one record, covering all of that task's decisions and changes. Also write one when a decision is made without a code change. Skip only edits with no decision behind them, such as typo or formatting fixes.
- Copy `docs/adr/template.md` to `docs/adr/YYYY-MM-DD-<short-description>.md`. Keep it under about 40 lines, and record only reasons and alternatives that were actually discussed or found.
- Commit the record with the work it describes, at the latest in the task's final commit.
- Do not rewrite an old decision. Write a new record that names the one it replaces, and change only the old record's status line to `Superseded by <file name>`.
- In MemPalace, store the decision as one or two sentences plus the record's path, not a second full copy.
- Never include secrets or personal data.

**Reading**

- Do not list, search, or open `docs/adr/` at session start or as routine research.
- Open a record only when the user asks about a past decision, when you are about to reverse or replace one, or when a MemPalace result points to it and you need the reasoning.
- Find it by file name or keyword search, then open only the matching file. Never read the whole folder.
- Records describe the past. Current code and this file win when they disagree.

## Commands

```bash
# Install app and server dependencies separately
npm ci
npm --prefix functions ci

# Start development server (live Firebase unless the emulator flag is set)
npm start

# Start Auth, Firestore, Functions, server compiler watcher, and Expo together
npm run dev:emu

# Start just the Firebase emulators
npm run emulators

# Run on specific platform
npx expo run:ios
npx expo run:android

# Lint
npm run lint

# App typecheck
npx tsc --noEmit

# Regenerate native code after native dependency changes (replaces native dirs)
npx expo prebuild --clean

# Production builds via EAS
eas build --platform ios --profile production
eas build --platform android --profile production

# App unit tests (jest-expo); test:tz re-runs the date suite in seven time zones
npm test
npm run test:watch
npm run test:tz

# App integration tests: lib/ against the Auth, Firestore and Functions emulators
# (builds functions; needs `npm --prefix functions ci`; stop dev emulators first)
npm run test:integration

# Server checks (separate TypeScript project and Vitest runner)
npm --prefix functions run typecheck
npm --prefix functions run build
npm --prefix functions run test:unit
npm --prefix functions test

# Integration tests alone: build first; this command starts the emulators
npm --prefix functions run test:integration

# Seed a paid plan for an existing emulator Auth user while emulators are running
npm --prefix functions run seed:plan -- <uid> pro yearly

# Fill the test account (or a uid) with made-up push / pull / legs training
npm --prefix functions run seed:training
```

Use a native development build for React Native Firebase; Expo Go does not include these native modules. The server targets Node 22. Emulator scripts require the Firebase CLI on `PATH` and Java 21+; `scripts/emulators.sh` selects an installed macOS JDK 21+ when available.

`functions/.secret.local` supplies `GEMINI_API_KEY` to the local Functions emulator. Guard-only integration tests use a throwaway value (see `.github/workflows/functions.yml`); actual coach conversations need a real Gemini key. Keep this file and `.env*.local` out of Git.

Run checks appropriate to the files changed. Root Jest excludes `functions/` and `integration/`; backend checks and app integration tests must run separately.

App test conventions: data-layer unit tests use the in-memory fake in `lib/firebase/__tests__/firestoreTestUtils.ts` (it mirrors React Native Firebase's modular API: `exists()` is a method, undefined fields throw, batches are atomic, and there is no default export, so namespaced `firestore()` calls fail) and the builders in `fixtures.ts`. Hook tests use `hooks/__tests__/queryWrapper.tsx`. App integration tests live in `integration/`, run with `jest.integration.config.js`, and map native modules to `integration/shims/`, which mirror React Native Firebase's device behaviour, including its error codes. Known bugs are pinned with `test.failing` plus a `FIXME:` comment, which Comment Anchors lists; remove both in the same change that fixes the bug. `constants/__tests__/contracts.test.ts` and `lib/firebase/__tests__/account.subcollections.test.ts` check app/server parity and account-deletion coverage, so keep them passing when adding collections or changing shared constants. Integration tests use `demo-hercule` and must run through `test:integration`, which sets emulator hosts. Stop the development emulators first if their ports conflict. Keep Vitest test files sequential because they share emulator state.

The Firestore fake captures immutable read-time snapshots; keep its fidelity tests passing when changing it. Server success-path tests use actual Genkit flows/tools with generation replaced at the network boundary, and callable tests use `onCall.run`. Emulator tests still exercise real request authentication, security rules, triggers, queries, transactions, and atomic increments. See `TESTING.md` for the audit findings and remaining risks.

## Architecture

**Hercule** is a React Native fitness tracker built with Expo SDK 58, React Native 0.88, React 19, Expo Router (file-based routing), React Native Firebase 27 (auth + Firestore + Cloud Functions), TanStack Query (server state, persisted to AsyncStorage), NativeWind (Tailwind CSS for RN), and an AI coach backed by Genkit running on Cloud Functions.

The mobile app and `functions/` have separate package manifests, lockfiles, TypeScript configurations, and test runners. App imports use `@/`; server imports use relative paths with `.js` extensions for NodeNext resolution.

### Provider hierarchy (`app/_layout.tsx`)

```
AuthProvider                 ← Firebase auth state + signOut/deleteAccount
  ConnectivityProvider       ← NetInfo online/offline detection
    PersistQueryClientProvider ← TanStack Query cache, persisted to AsyncStorage
      BottomSheetModalProvider ← @gorhom/bottom-sheet portal host
        ThemeProvider         ← Navigation light/dark theme inside AppSetup
          Stack.Protected     ← Guards (tabs), (screens) behind isAuthenticated
```

`AccountQueryProvider` waits for auth initialization and keys the query-provider subtree by Firebase UID. `lib/queryCache.ts` creates separate QueryClient instances and persisted keys for each UID (including signed-out state) and backend. Never restore an unscoped cache into a signed-in session; old in-flight requests must stay attached to their old client.

Inside `(tabs)/_layout.tsx`, tab screens are additionally wrapped in `ChatProvider` → `ActiveProgramProvider` (AI chat state and the user's active program, both scoped to the authenticated tab bar).

The tab bar is Expo Router's `NativeTabs`: Liquid Glass on iOS 26, the Material 3 navigation bar on Android.

- The system draws the bar. No JS code can measure it or draw behind it, and `useBottomTabBarHeight` throws. On iOS, `useSafeAreaInsets().bottom` inside a tab includes the bar; on Android `NativeTabs` ends the screen above it.
- Tab pages scroll behind a glass header and start at the top of the screen. Wrap a page in `GlassPage` with a `GlassTitle`, spread `scrollProps` of `useGlassHeader` on its `ScrollView`, and add the hook's `height` to the content's top padding and to `progressViewOffset` of its `RefreshControl`. The header measures itself before the first frame is drawn, so never work its height out from line heights: Android 14 scales large text less than the text size says.
- That hook sets the insets itself on iOS, tab bar included, because `scrollTo` ignores the automatic ones and they would add the status bar twice. Keep `disableAutomaticContentInsets` on every tab on iOS, and off on Android, where it keeps the page above the bar.
- Offset 0 is the top of every tab page. Call `useScrollToTop` in each page (the coach passes `scrollToTop` of `useFollowEnd`, which also stops following the reply), and subtract the header's `height` when scrolling to something further down.
- Android blurs only what is inside a `BlurTargetView`. Keep the header outside its page's target and after it, as `GlassPage` does. Android 11 and older get an almost opaque header without blur. expo-blur drops the radius it gets before its target is set, so `GlassHeader` sends the intensity a second time; judge the blur after a cold start, never after a hot reload.
- Do not use `dark:` classes in tab screens. When the theme changes, NativeWind updates them in hidden tabs too, and React can report an error (seen with exercise rows). Use `Colors[theme]` or one grey that suits both themes.
- Native tabs mount every tab at launch. Keep `activityEnabled`, which stops hidden tabs from running effects; effects run again each time a tab is opened.

### Route structure (`app/`)

| Route | Purpose |
|---|---|
| `index.tsx` | Start screen: picks the first route, under the native splash |
| `signin.tsx` | Sign-in screen |
| `(tabs)/` | Main tab bar (`NativeTabs`): Home (`index`), AI coach (`ai`), Calendar (`calendar`), Profile (`profile`) |
| `(screens)/onboarding/` | Profile setup (name, birthday, gender, measurement unit), minimum-age validation, analytics consent |
| `(screens)/logExercise/` | Log a new exercise |
| `(screens)/editExercise/` | Edit an existing exercise log |
| `(screens)/createProgram/` | Create a workout program template |
| `(screens)/editProgram/` | Edit an existing program, or delete it from the header |
| `(screens)/settings/` | Plan/AI usage card, profile, analytics consent, measurement and rep preferences |
| `(screens)/deleteAccount/` | Account deletion flow |
| `(screens)/devTools/` | Development builds only: opens the screens users see once or rarely |

### Startup splash

The native splash covers the app until the first screen is drawn, so startup never shows an empty screen.

- `app/_layout.tsx` calls `holdSplash()`; `useSplashHandoff` hides the splash for every screen except sign-in, which hides it when its background image has loaded. `MAX_SPLASH_MS` is the limit if neither happens.
- Do not add fixed delays to the start screen, and give anything it waits for a time limit, as `lib/startRoute.ts` does.

### Developer Tools (`app/(screens)/devTools/`)

Settings shows a Developer Tools row in development builds (`__DEV__`). It lists every screen that is hard to reach on demand.

- **Whenever you add a screen, modal, or prompt that users see only once or only in some situations** (onboarding, a tutorial, a what's-new page, a permission or consent prompt, an error screen), add a button for it to `DEV_SCREENS` in `app/(screens)/devTools/index.tsx` in the same change. Remove the button when the screen is removed.
- If the screen saves data, records that it was seen, or redirects, give it a preview mode: open it with `DEV_PREVIEW_PARAMS`, check `useIsDevPreview()` in the screen, and skip those effects. Show `ClosePreviewButton` if it has no way back.
- Keep all of this behind `__DEV__`, including the route itself, because Expo Router registers every file in `app/`.

### Data layer (`lib/firebase/`)

Client data helpers live in `lib/firebase/`; auth state is managed in `context/AuthContext.tsx`, and server Admin SDK access lives in `functions/src/data/`. Most client data files map to a Firestore subcollection under `users/{uid}/`:

| File | Subcollection | Responsibility |
|---|---|---|
| `exercise.ts` | `fitnessLogs`, `exerciseNames` | CRUD for exercise logs; streak tracking on add. `addExerciseLog` writes the log, streak, and name in one batch |
| `label.ts` | `labels`, `dayAssignments` | Workout day labels (e.g. Push/Pull/Legs) and date assignments |
| `program.ts` | `programs` | Workout program templates |
| `streaks.ts` | `users` root doc | Weekly streak read/write helpers |
| `user.ts` | `users` root doc | User settings (measure: kg/lbs) + user profile |
| `weight.ts` | `weightLogs` | Body weight tracking entries |
| `account.ts` | — | Account deletion; walks and deletes every subcollection (Firestore doesn't cascade) |
| `credentials.ts` | — | Google/Apple sign-in credential helpers, shared by sign-in and reauthentication |
| `testSignIn.ts` | — | Signs in to a made-up account; works only with the Auth emulator |
| `emulators.ts` | — | Development-only SDK connection setup, imported first by the root layout |
| `firestoreTypes.ts`, `authTypes.ts` | — | The Firestore reference and snapshot types the data layer and its fake share, and Auth types read off the modular functions |

Use React Native Firebase's modular API only (`getFirestore()`, `doc()`, `getDoc()`, `getAuth()`, and so on). The namespaced API (`firestore()`, `auth()`, `appCheck()`, `Firebase*Types`) is removed in v26. Build document references from the root (`doc(getFirestore(), "users", uid, ...)`), as the data layer does throughout.

React Native Firebase 27 uses Firebase Apple 13, which ships only through Swift Package Manager. `app.config.js` therefore sets `useFrameworks: "dynamic"` and gives `@react-native-google-signin/google-signin` `iosDependencyManager: "spm"`, so Firebase and GoogleSignIn share one copy of Google's libraries. Keep both settings: static frameworks or CocoaPods GoogleSignIn break that. Keep the `firebase` devDependency on the version `@react-native-firebase/app` pins. `logEvent` is fire-and-forget and returns nothing, so `lib/analytics/client.ts` catches only its synchronous throws.

React Native's strict TypeScript API types refs by instance: use `useRef<ScrollViewInstance>`, `TextInputInstance` and `ViewInstance`, not the component names. `types/react-native-masked-view.d.ts` replaces masked-view's outdated types.

Day assignments use the local calendar date as the document ID. Assignment and deletion helpers transactionally update the assignment and all affected label `dates` arrays. Reassignment folds existing random-ID records for that date into the canonical document and removes their former owners' date references. Keep all ownership writes in the transaction; old clients that still create random IDs do not participate in this concurrency contract.

Body-weight documents store a `measure` field alongside `weight`. `lib/firebase/weight.ts` converts mixed-unit history to the user's selected unit when reading. Legacy entries without `measure` use the user setting until a unit change tags/converts them in chunk transactions. Keep each value and its unit in the same write; new entries capture the setting transactionally so interrupted conversions and retries remain safe.

Validate domain documents with Zod schemas in `types/types.ts`. Document schemas have `WithId` variants where a Firestore document ID is needed (e.g. `ExerciseLogWithIdSchema`); scalar and settings schemas do not all have one. Server equivalents live in `functions/src/data/schemas.ts` and request/response schemas in `functions/src/types.ts`; keep shared shapes aligned when changing them. Read lists of logs with `lib/firebase/readDocuments.ts`: it leaves out a document that cannot be read and reports it, so that one bad log does not hide a whole day.

Query options that more than one component needs live in `lib/queries/`, one file per domain; use them instead of repeating a key and its fetcher. Reuse query keys from `constants/QueryKeys.ts` and invalidate affected queries after mutations. AI usage query options are shared in `lib/ai/aiUsageQuery.ts` so chat, badges, and the settings plan card observe the same cache entry.

### AI coach (`lib/ai/`, `components/ai/`)

`lib/ai/coachServer.ts` calls a Cloud Function (`httpsCallable`, `europe-west2`) that runs the coach logic in Genkit server-side — no AI/model code runs on-device. It can return a chat `reply` and/or a proposed `program` (a draft `ProgramSchema`). `lib/programLabels.ts` reconciles an AI-proposed program's day labels against the user's existing labels (matching by `description`) before it's accepted. Chat state lives in `hooks/useChatBox.ts`, exposed app-wide via `ChatContext`. `lib/ai/coachErrors.ts` classifies refusals; match callable error codes in both spellings, because React Native Firebase sends them bare (`resource-exhausted`) on device while the Firebase JS SDK prefixes them (`functions/resource-exhausted`). UI pieces (`CoachHeader`, `ChatBubble`, `CoachReply`, `CoachSteps`, `ChatComposer`, `ProgramProposalCard`, `SuggestionPills`, `UsageBar`, `CoachDisclaimer`) live in `components/ai/`.

Replies stream. While a turn runs, the server sends `status` chunks (the step it is really on; `thinking` again after each round of tools) and `text` chunks; `lib/ai/coachProgress.ts` reads them and owns the wording of each step.

- Chunks are a preview. The callable's final result is authoritative and replaces them. Keep the preview out of `messages`, because that is sent back as history.
- A `status` chunk discards the text before it: that text was a line written before a tool call, not the answer.
- When you add a coach tool, report its step inside the tool with `reportStep`, after its input is validated and before its work starts, and add the step to `CoachChunkSchema` in `functions/src/types.ts`, and `lib/ai/coachProgress.ts`. The app ignores steps it does not know.
- Every tool has an animation in `components/ai/scenes/`, drawn with the user's own days and programs. Add one for a new tool to `SCENES` in `CoachSteps.tsx`, and give it something to show for an account without data. `thinking` has only its line.
- `CoachReply` draws a turn from its first step to the finished reply; keep it mounted under one key, or the reply is typed again. `usePacedSteps` keeps each tool on screen long enough to be seen, and `useTypewriter` smooths the text that has arrived. Both only delay what is shown.
- A finished reply keeps its `steps` in `messages` for the strip of training days, which shows as many days as fit in one row. Never send them back as history.
- Judge changes in Developer Tools > Coach Animations, which plays both kinds of turn without AI.
- Keep the `text/event-stream` content type that `chatWithCoach` sets. Without it, iOS holds back the first 512 bytes, which hides all progress until the reply is finished. The JS SDK, Android, and the tests do not show this.
- Keep `COACH_TIMEOUT_MS`: the native SDKs never report a stream that ends without a result.
- Android puts a streamed refusal's reason one level deeper (`details.details.reason`); `coachErrors.ts` reads both.

### Cloud Functions (`functions/src/`)

- `index.ts` exports deployed callables (`ping`, `chatWithCoach`, `getUsagePercentage`) and background triggers. New deployed functions must be exported here.
- `ai/` holds Genkit setup, the coach flow, system prompt, user-data tools, formatting, and program draft conversion. Model configuration lives in `ai/genkit.ts`; the system instruction lives in `ai/prompt.ts`.
- Authenticate and validate callable input before checking quota and calling Gemini. Tools take the Firebase UID from verified server context, never request data or model-selected arguments; the Admin SDK bypasses Firestore rules.
- `quota/` enforces total-token allowances, headroom, a burst/refill bucket, usage periods, and entitlement expiry. `ai/usageMeter.ts` adds up every model call in a turn, because Genkit's `response.usage` covers only the last one; never meter from `response.usage`. `recordUsage` charges successful turns, and failed turns only log their usage; rate-limit and allowance refusals share `resource-exhausted` and are distinguished by `details.reason`.
- `account/` initializes free usage on Auth creation and deletes server-only usage/customer documents on Auth deletion. `consent/` records analytics consent changes. `telemetry/` logs AI-turn metadata without message text.
- Keep `europe-west2` aligned with `constants/firebase.ts`, function/trigger region declarations, and `firebase.json`.

### Subscription and usage state

The shared tier vocabulary is `free | pro | max` in `types/types.ts` and `functions/src/quota/caps.ts`. `functions/src/revenuecat/` validates customer documents from the RevenueCat extension and transactionally syncs the current plan to `aiUsage/{uid}`. Customer documents belong in the top-level `revenuecatCustomers` collection.

`aiUsage`, `revenuecatCustomers`, and `consentEvents` are server-only top-level collections, denied to clients by `firestore.rules`. Never move them under the client-writable `users/{uid}` tree. Adding a user subcollection requires updating the deletion list in `lib/firebase/account.ts`.

`getUsagePercentage` and coach replies share the usage contract: `percentUsed`, `resetsAt`, `tier`, `activeUntil`, and `billingPeriod`. Expose percentages and dates to the app, not token counts, caps, or cost. Keep client fallback behavior for older responses and unknown tiers/periods. `useSubscriptionTier`, `constants/subscriptionTiers.ts`, `lib/planSummary.ts`, and `components/cards/PlanUsageCard.tsx` handle display.

Keep allowance refill (`periodEnd`) separate from paid access expiry (`entitlementExpiresAt`). Period arithmetic is UTC; a timer must never extend an entitlement. Billing-period display reads `_monthly`/`_yearly` or `:monthly`/`:yearly` at the end of product IDs.

The repository has server sync and plan UI, but no RevenueCat purchase SDK or paywall integration. Paid caps are marked provisional in `quota/caps.ts`; code presence does not prove subscriptions or the extension are live. Verify external configuration before making such claims.

### Analytics (`lib/analytics/`)

`client.ts` wraps Firebase Analytics (`logEvent`, `setCollectionEnabled`); `consent.ts` / `consentPrompt.ts` handle the opt-in consent flow during onboarding; `pendingSignUp.ts` flushes a queued sign-up event once consent is granted; `events.ts` centralizes event name/param constants.

`client.ts` also sends the same events to PostHog. `posthog.ts` manages the shared client and blocks events, errors, and logs until the current account's consent is applied. The auth boundary disables capture and clears the old identity on account changes. Identify with the Firebase UID only. Disable provider autocapture with Expo Router; route events come from `useScreenTracking`. PostHog settings are `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`, embedded through `app.config.js`; missing settings disable PostHog without stopping the app.

Server AI tracking in `functions/src/ai/posthog.ts` requires both the request's current consent flag and stored `users/{uid}.analyticsConsent === true`. Use the verified UID. Send usage, latency, tool names, and static failure details only. Do not send prompts, replies, tool inputs, or tool outputs. Flush each tracked turn and contain SDK failures. `functions/` needs its own PostHog environment settings. Code presence does not prove that events reach PostHog.

Collection starts off in `firebase.json` (Android) and `app.config.js` (iOS), then follows the stored `users/{uid}.analyticsConsent` choice. Route tracking uses `hooks/useScreenTracking.ts`. Send app analytics through `lib/analytics/client.ts`, and keep event parameters free of message text and personal data. The current onboarding prompt is for analytics; do not infer a separate AI-consent gate from old comments or documentation.

### Offline support

`ConnectivityContext` and TanStack Query's `onlineManager` both follow NetInfo through `lib/connectivity.ts`.

Without a connection, a mutation fails at once with `OfflineError` (`lib/offlineMutations.ts`), before its own `onMutate`, so `onError` must not rely on `onMutate` having run. Pass that error to `handleMutationError`, which tells the user and leaves the page as it is. Give a mutation that the app starts by itself `meta: WAITS_FOR_CONNECTION`: it waits silently and runs once back online.

There is no separate offline page: `hooks/useServerErrorHandler.ts` only shows an alert after network failures while offline. The normal log page works offline: its mutation has `networkMode: "always"` and `meta: WAITS_FOR_CONNECTION`, so it reaches the outbox. `lib/sendExercises.ts` keeps each exercise on the phone first (`lib/pendingExercises.ts`, per account), then sends it under a fixed ID, so sending it twice saves it once. `useSendPendingExercises` in the root layout sends what is left on start, on return to the app, and on reconnect; Home and Calendar show it as not saved online yet. Signing out keeps these entries. Any code that clears AsyncStorage must keep them too (`isPendingExercisesKey`). After a log is saved, call `invalidateAfterLogging`.

`lib/offlineStorage.ts` holds only device preferences.

### Reuse the installed app

A native build takes minutes and several gigabytes of memory. When you test or review on an emulator, simulator, or phone, use the development app that is already installed. Do not rebuild or reinstall it for each task, branch, or review.

- **Check first.** The store app cannot load development code, so check that the installed app is a development build. On Android, list the candidates with `adb shell pm list packages | grep fitnessChronicle`; `adb shell run-as <package> id` succeeds only for a development build. On an iOS simulator, look for `com.siar.konyar.fitnessChronicle-dev` in `xcrun simctl listapps booted`. If a development build is there, start Metro (`npm run dev:emu`, or `npm start` for live Firebase) from the checkout you are testing and open the app. Metro delivers that checkout's JavaScript, so switching branches or worktrees needs no build.
- **Do not rebuild for** changes to TypeScript, JavaScript, styles, images loaded by the code, tests, documentation, Firestore rules, or `functions/`. Reload the app instead. If it shows old code, restart `npm run dev:emu`, which also clears Metro's cache. Do not restart with a plain `npx expo start`: it drops the emulator flag, and the app then uses live Firebase.
- **Rebuild only when** the app is not installed, or the native code differs from the installed build:
  - a package with native code was added, removed, or changed version, including Expo SDK and React Native upgrades;
  - native settings in `app.config.js` changed, such as plugins, permissions, the app icon, the splash, or identifiers;
  - `plugins/`, `google-services.json`, or `GoogleService-Info.plist` changed;
  - the app reports a missing native module, or a runtime version that does not match.
- **Before rebuilding,** tell the user which of these reasons applies. `expo run` does not update an existing `android/` or `ios/` directory, so regenerate it first with `npx expo prebuild --clean --platform <android|ios>`. Build only the platform you are testing.
- **Do not build while an emulator or `npm run dev:emu` is running** on a computer with 16 GB of memory or less: together they can use all of it, and the system then kills programs. Close the ones you started, and ask before closing the user's. Build the Android app with `./gradlew app:assembleDebug --no-daemon --max-workers=2 -PreactNativeArchitectures=x86_64` from `android/` (use the device's architecture), then start the emulator and run `adb install -r` on the APK.
- **Leave one copy on the device.** Install over the old app: the same identifier replaces the old build and keeps the sign-in and data. If the identifier changed, uninstall the old development app after the new one opens. If an install fails because of a signature or space problem, uninstall the old development app and install again. Never uninstall an app from a physical phone without asking, because it may be the user's store copy.
- **Clean up the build.** Delete any APK you copied to the device or outside the build directory. Leave the main checkout's `android/` or `ios/` directory in place until the next rebuild regenerates it, and keep the Gradle cache in `~/.gradle`, which survives that and makes the next build faster. In an issue worktree, delete the generated `android/` or `ios/` directory once the app is installed.

### Local emulator workflow

`npm run dev:emu` runs `scripts/dev-emulators.sh`: it builds the server, starts Auth/Firestore/Functions, waits for readiness, starts the server compiler watcher, then starts Expo with `EXPO_PUBLIC_USE_EMULATORS=true`. Emulator/watcher output goes to `.emulators.log`; the Emulator UI is at `http://localhost:4000`. Shutdown exports data to `emulator-data/`, imported on the next start.

`lib/firebase/emulators.ts` must remain the first import in `app/_layout.tsx` so SDK connections happen before requests. It gates on `__DEV__` and the flag, discovers the host from Metro, and connects Auth `9099`, Firestore `8080`, and Functions `5001` in `europe-west2`. The Firebase iOS SDK refuses to send sign-in tokens over HTTP to a LAN address, so `plugins/ios/withFunctionsEmulatorTokens.js` makes each `pod install` patch React Native Firebase to allow it, in debug builds connected to an emulator only. The old `EXPO_PUBLIC_USE_FUNCTIONS_EMULATOR` switch is superseded. Keep the current flag command-scoped rather than in `.env.local` so plain `npm start` stays live.

**Use `npm run dev:emu` for development and testing**, and sign in with the **Test sign-in** button on the sign-in screen. It appears only with the emulators, and signs in to one made-up account (`lib/firebase/testSignIn.ts`) that keeps its data between runs. The Google button still opens Google's real sign-in, which rejects an Android build whose signing key is not registered in Firebase. If Android asks to let the app find nearby devices, allow it: without that permission the app cannot reach the emulators.

**Close your old servers before you start new ones.** Before starting or restarting Metro, the Firebase emulators, or any other server, stop the ones you started earlier and check that their ports are free (`8081`, `8080`, `9099`, `5001`, and `4000` for this project). Do not move to another port to get around an old server. Stop the whole job, including any wrapper shell or terminal around it, so that no background job is left behind, and do the same when you finish. Stop only what you started: if a port belongs to the user or another thread, leave it running and say so.

The persisted query cache has separate account and live/emulator keys; the native Firestore cache does not. When switching hosts, sign out first, because iOS can keep the Firebase session in the Keychain after an uninstall. Then clear the dev app's data (`adb shell pm clear <package>` on Android, which also resets its permissions; on iOS, uninstall it and install the existing build again) and check that the app opens signed out. This needs no rebuild. Clearing also deletes exercises logged offline and not yet synced, so ask the user before doing it on a physical phone. Analytics and Crashlytics have no emulator, and the coach still calls Gemini. `seed:plan` writes a fake customer document for an existing emulator Auth UID so the real sync trigger applies the plan.

### Configuration and delivery

`app.config.js` holds the store-facing app version, plugins, Firebase config paths, and production/dev app identifiers selected by `APP_ENV`. `eas.json` defines build profiles and remote build numbering. Generated `ios/` and `android/` directories are ignored; persist native configuration through Expo config/plugins.

`.github/workflows/functions.yml` typechecks, builds, and tests the backend with Node 22 and Java 21; successful pushes to `main` deploy functions. `.github/workflows/release.yml` creates a draft GitHub release from `app.config.js`'s version. Mobile builds/submission use EAS separately. Keep documentation-only work local unless publishing is part of the user's request.


### Shared types (`types/types.ts`)

Infer domain types from Zod schemas with `z.infer<typeof SomeSchema>`. Key schemas: `ExerciseLogSchema`, `SetSchema` (discriminated union on `measure`: kg/lbs/time/distance/steps), `LabelSchema`, `DaySchema`, `ProgramSchema`/`ProgramDaySchema`, `WeightSchema`, `UserSettingsSchema`, `UserProfileSchema`, `SubscriptionTierSchema`, `ChatMessageSchema`. Prefer existing helpers in `lib/dateUtils.ts` for local workout dates and week calculations; keep server billing dates in UTC.

### Components (`components/`)

Organized by domain: `exercise/`, `calendar/`, `cards/`, `display/`, `modals/`, `lists/`, `auth/`, `ai/`, `ui/`. Shared primitives: `ThemedView`, `ThemedText`, `ThemedTextInput`, `ThemedBottomSheetTextInput` handle dark/light mode automatically. `ThemedBottomSheetModal` supplies `InsideBottomSheetContext`; consumers such as `LabelEditor` and `SetNumberField` select the appropriate input. `ThemedBottomSheetTextInput` itself always wraps Gorhom's `BottomSheetTextInput`.

### Pages, sheets and rows (`components/ui/`)

Use these shared parts for new screens instead of building their look again:

- **Form page:** `FormPage` draws the page's own header, its scrolling content and one button fixed to the bottom. The route's `_layout.tsx` hides the native header. Use `FormLayout` directly for another kind of header, as `AddProgramExerciseModal` does. `TitleInput`, `SectionHeading` and `FieldError` go inside. Log and Edit exercise share `ExerciseFormPage`; Create and Edit program share `ProgramForm`.
- **Orange sheet:** `OrangeSheet` for a sheet to choose from or look at, with `HeadPill` and `CalendarIcon` in its head. Pass `stackBehavior="push"` to open it above another sheet. A sheet's content is drawn in a portal above the providers of the tab bar, so read `ActiveProgramContext` in the component that renders the sheet and pass the values in. `ThemedBottomSheetModal` closes the top sheet on Android's Back button and keeps sheets below the status bar. `ChooseLabelSheet` is the one label picker, for days in the calendar and in programs.
- **Slide:** anything that opens, appears or leaves in place goes in `SlideOpen`, with its margins inside. For a list, `useSlidingRows` keeps a removed row until it has slid shut. `useKeepInView` with `useOpenView` scrolls an opened panel into view. Keep its `overflow: "scroll"`: with `hidden`, a closed panel measures its content as 0.
- **Empty card:** `EmptyList` is the placeholder of a card whose list has nothing in it yet, above a secondary `Button` that adds the first item.
- **Rows and tints:** `useRowSurface(onCard)` gives a row's fill: card colour on a page or sheet, paper colour on a card, where card colour would not show. `textTints.ts` has the hairline, faint fill and placeholder colours. `AddRow` ends a list that can grow.
- **Buttons:** `IconButton` for edit, delete, cancel, save, copy and select: a bare icon, without a circle. The filled circle, `RoundedButton`, is only for Share and Send. `Button` is for a main or secondary action with text.
- **Unit switch:** `UnitToggle` is the system's segmented control from `@expo/ui`, in Liquid Glass on iOS 26. Android, skeletons, and iOS builds without that module get `UnitPill`. Never import `GlassUnitSwitch` directly: it fails without the module.
- **Sets:** `SetEditor` with `useExerciseSets` edits sets (`repsOnly` in programs). `lib/setTypes.ts` and `lib/setValues.ts` own the set types, units and number rules.

- **Refresh and leaving:** use `useRefresh` for pull to refresh and `useConfirmLeave` for a form with unsaved input.
- **Number fields:** pass `NUMBER_RETURN_KEY` as `returnKeyType`. A named key adds a bar on iOS that takes taps meant for the page.

Exercise names are stored in lower case (`toStoredName`) and shown with `toTitleCase`. Old logs may have other capital letters, so compare names with `isSameExerciseName` and query every form from `nameForms` (`lib/exerciseNames.ts`). Never use `textTransform` on an input, because iOS then changes the text it stores; `ExerciseNameInput` shows title case only while it does not have the focus.

A program is deleted only from the Edit program header (`useDeleteProgram`). A day becomes a rest day through the "Rest day" pill in its label sheet. The open form keeps that day's label and exercises, and `toSavedDays` leaves them out when saving.

### Home Screen widget (`widgets/`)

`expo-widgets` draws three widgets. Two share their data: `TrainingWidget`, a grid of the last weeks in a wide and a small (2x2) size, and `MonthWidget`, a large (4x4) calendar of the current month. `useTrainingWidget` in the root layout sends them the user's days whenever they change, and empties them after signing out. The third, `ProgramWidget` (4x4), shows today's workout. The widgets never read Firebase.

- Each has two layouts, such as `TrainingWidgetIos.tsx` (SwiftUI) and `TrainingWidgetAndroid.tsx` (Jetpack Compose). Change both together, and keep the squares of both widgets alike.
- `ProgramWidget` has data of its own: `lib/programWidget.ts` works out what it shows on each of the next 14 days (workout, rest day, the latest workouts of this and last week without a program, or an invitation when there are none), and `useProgramWidget` sends it. The layouts only draw the content of the day. Never send null to a widget: Android refuses the whole update, and only a log line tells. Leave the value out. Both hooks read through `useWidgetDays`. Orange means a workout today; a rest day shows a moon of glass squares, whose grid `MOON` is in both `ProgramWidgetIos.tsx` and `withWidgetGlass.js`.
- The small size is a second family (`systemSmall`) of the same widget on iOS. Android needs a widget of its own for each size in its picker: `TrainingWidgetSmall` reuses the Android layout, and is listed in `app.config.js`, `lib/trainingWidget.ts` and `withWidgetRefresh.js`.
- Only the body of the function marked `"widget"` reaches the widget. Declare every constant and helper inside it, and pass everything else in as props, colours included.
- Import with relative paths in `widgets/`: the native build leaves `@/` imports empty.
- Load the widget only through `lib/trainingWidget.ts`: importing it fails in a build without the native module.
- On Android a row or column holds at most ten children, and only a few components and modifiers work (see the Expo docs). `plugins/android/withWidgetRefresh.js` makes Android draw it again every hour, for the change of day. An iPhone gets the next 6 days in advance; keep that number and the shapes per square low, because iOS gives a widget little memory.
- The grid fills the widget: 15 weeks on iOS (7 in the small size), and 10 to 15 on Android (from 4 in the small size), whichever fits. `WIDGET_WEEKS` is the most either shows. `plugins/android/withWidgetSize.js` patches `expo-widgets` during prebuild so that Android passes on `environment.widgetSize`; remove it once the package does that itself. On iOS the squares stretch by themselves.
- The glass look is drawn: a sheen and a rim over each square. Android takes them from drawables that `plugins/android/withWidgetGlass.js` writes, white only; keep them equal to `trainedGlass` and `untrainedGlass` in `widgets/types.ts`, which iOS draws with one shape per square. Android cannot blur behind a widget, and iOS adds its own Liquid Glass only on a clear or tinted Home Screen.
- Changing a layout needs only a reload of the app. Changing the widget's entry in `app.config.js`, or a drawable, needs a native build.

### Loading states (`components/ui/SkeletonScope.tsx`)

A loading screen is the real screen drawn as a skeleton, never a second layout, so changing a layout changes its skeleton too.

- **Wrap whatever waits for its first load in `<SkeletonScope loading={...}>`** (`fill` for a whole screen). Do not add spinners, "Loading..." text, or hand-made placeholders for it. Buttons that save something keep their spinners.
- A scope without `fill` is only as tall as its content. Do not put `flex-1` on its direct child: the child gets squashed when something above it changes height.
- `loading` means the first load only: use `useFirstLoad([...])` with the query options in `lib/queries/`, or `isLoading`; never `isFetching`. Cached data, errors, and offline show the normal screen.
- While loading, render the same components with samples from `constants/skeletonSamples.ts`. Samples must never reach form state, the query cache, or a mutation.
- Inside a scope use `ThemedText`, `SkeletonText` instead of `Text`, the icons in `components/ui/Icons.tsx`, `ThemedSwitch`, and the shared buttons and inputs. Any other coloured element adds `useSkeletonBlock()` last in its `style`, in a component below the scope rather than the one that renders it.
- Add new screens to `PAGES` in `__tests__/app/skeletons.test.tsx`. It fails when text or an accent colour shows through, or when the skeleton and the loaded layout differ. Also list each request the page waits for in the "waits for each request it needs" test.
- A read that a screen waits for must not wait for a write: without a connection, Firestore writes settle only after reconnecting.

### Styling

NativeWind (Tailwind) for styling. Use `ThemedView`/`ThemedText` for theme-aware containers and text. Color scheme via `useColorScheme` hook.

**CRITICAL — prefer `className` over `style` at all times.**

- Always use NativeWind `className` for layout, spacing, colors, typography, borders, and shadows.
- Only use the `style` prop when the value **cannot** be expressed as a Tailwind class — for example: dynamic numeric values computed at runtime (e.g. `paddingTop: topPadding`), runtime theme tokens from `Colors[theme]`, animated styles, shadow objects requiring JS values, or platform-specific values with no Tailwind equivalent.
- Never use `style` to set colors, font sizes, font weights, padding, margin, border radius, or flex properties that have a direct Tailwind class.
- **Never set `fontSize` or `lineHeight` manually via `style` on `ThemedText` (or any text).** Always use a Tailwind font-size class (`text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`, `text-4xl`) and `leading-*` for line height. The font-size scale is defined in `tailwind.config.js`; only `text-base` and `text-2xl` bring a line height. When a design needs a size the scale does not have, use a pixel class such as `text-[22px] leading-[28px]`.
- Write a design's exact dimensions as pixel classes (`h-[44px]`, `px-[16px]`). The spacing scale is in rem, and NativeWind's 1rem is 14 px on a device, so `p-4` is 14 px, not 16.
- Only reach for `StyleSheet.create()` when there is a concrete reason it cannot be done with `className` or an inline `style`. Do not use it as a default pattern for new components.

**CRITICAL — always use colors from `constants/Colors.ts`.**

- Never hardcode hex values, RGB, or Tailwind color classes (e.g. `text-red-500`, `bg-blue-600`) for app colors.
- Always read the current theme with `const theme = useColorScheme() ?? "light"` and reference `Colors[theme].<token>` (e.g. `Colors[theme].highlight`, `Colors[theme].danger`).
- Available tokens: `text`, `background`, `tint`, `icon`, `tabIconDefault`, `tabIconSelected`, `calendarMarker`, `secondary`, `tabBackGround`, `cardBackground`, `cardBorderColor`, `inputBackground`, `input`, `separator`, `mutedText`, `highlight`, `accentBlue`, `accentPurple`, `accentTeal`, `success`, `warning`, `danger`, `elevation`, `skeleton`, `transparent`.
- Tailwind color classes are only acceptable for structural grays with no semantic meaning (e.g. `border-gray-200/50`) when no `Colors` token applies.
