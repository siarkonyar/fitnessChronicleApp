# Show training days in a Home Screen widget built with expo-widgets

- Date: 2026-12-31
- Status: Superseded by 2027-01-01-separate-streak-widget.md
- Related: issue #93

## Context

The user asked for a Home Screen widget like GitHub's activity card, with label emojis and the streak, on both iOS and Android.

## Decision

- `expo-widgets` draws it on both platforms from TypeScript, without native code of our own.
- The user chose the layout with the streak beside the grid. A day with an exercise has the `highlight` colour, any other day the muted `skeleton` colour, and the label is drawn on top of the square. Today has no mark of its own: the user asked for it to look like the others.
- Ten weeks are shown, because Android allows ten children in a row. Weeks start on Monday, as the streak's do, although the calendar page starts them on Sunday.
- The grid fills the widget, because the user found a fixed size left too much empty space. `expo-widgets` 58.0.35 does not tell the Android widget its size, so `plugins/android/withWidgetSize.js` adds that during prebuild.
- The app sends the data and the widget only draws it. Months before this one are read once a day, to limit Firestore reads.
- Android draws the widget again every hour, so that it moves to the new day without the app.

## Alternatives considered

- Only the grid, or only this week in large squares: shown to the user, who chose the grid with the streak.
- `react-native-android-widget` with `@bacons/apple-targets`: two libraries, and Swift code for iOS.

## Changes

- `widgets/`, `hooks/useTrainingWidget.ts`, `lib/trainingWidget.ts`, `plugins/android/withWidgetRefresh.js`, and the widget's entry in `app.config.js`.
- `@expo/ui` is part of Android builds again, because the widget needs it.

## Consequences

- Both apps need a new native build. iOS gets an extension with its own identifier and an app group, which need signing.
- Checked on an Android 17 emulator. The iOS widget was only generated, not compiled or seen.
- After a change of theme, Android keeps the old colours until the app is opened or the next hourly refresh.
- The streak is the stored one, as on Home, so it does not drop to 0 after a missed week until the next log.
