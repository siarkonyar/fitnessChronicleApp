# Add a small size of the training days widget

- Date: 2027-01-02
- Status: Accepted
- Related: issue #93; extends 2027-01-02-glass-training-widget.md

## Context

The user asked for a 2x2 widget that looks exactly like the wide one, only narrower.

## Decision

- Both sizes use the same layout, colours and data. The small one shows fewer weeks: 7 on an iPhone, and as many as fit on Android.
- On iOS it is a second family of `TrainingWidget`. On Android it is a second widget, `TrainingWidgetSmall`, because Android lists each size in its picker as a widget of its own.

## Alternatives considered

- A separate small widget on iOS too: a second entry in the gallery and a second update for the same picture.

## Changes

- `widgets/`, `lib/trainingWidget.ts`, `app.config.js`, `plugins/android/withWidgetRefresh.js`.

## Consequences

- The small size appears only after a new native build.
