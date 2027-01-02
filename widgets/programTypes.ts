import { Colors } from "../constants/Colors";
import { EMPTY_WIDGET, withAlpha, type TrainingWidgetColors } from "./types";

/*
 * What the program widget shows. The app works out the content of each coming
 * day (lib/programWidget.ts), so the layouts only draw the one of today.
 */

/** An exercise and its sets, such as "4 × 8". */
export interface WidgetExercise {
  name: string;
  sets: string;
}

export interface WidgetWorkout {
  title: string;
  /** The label's emoji or letter; empty without a label. */
  symbol: string;
  exercises: WidgetExercise[];
}

/** A workout of another day: "Tomorrow", "Yesterday", "Tuesday". */
export interface DatedWorkout extends WidgetWorkout {
  when: string;
}

export interface WeekSquare {
  letter: string;
  state: "trained" | "untrained" | "coming";
  symbol: string;
}

/** Without null anywhere: Android refuses it. Leave a value out instead. */
export type ProgramWidgetContent =
  | {
      kind: "program";
      program: string;
      /** Such as "Day 5 of 7". */
      position: string;
      /** Missing on a rest day. */
      today?: WidgetWorkout;
      /** The workout before a rest day, without its exercises. */
      last?: { when: string; title: string; symbol: string };
      /** The next two days. A rest day has no exercises and says "Rest". */
      next: DatedWorkout[];
    }
  | {
      kind: "recent";
      /** Such as "4 days trained", or "3 days last week" before the first. */
      summary: string;
      week: WeekSquare[];
      latest: DatedWorkout;
      /** Up to two more. An iPhone has room for one. */
      earlier: DatedWorkout[];
    }
  | { kind: "message"; title: string; text: string; button: string };

export interface ProgramWidgetColors extends TrainingWidgetColors {
  muted: string;
  /** Text on orange, in both themes. */
  ink: string;
  onInk: string;
  hairline: string;
}

export interface ProgramWidgetProps {
  /** The content of today and the coming days, by YYYY-MM-DD. */
  days: Record<string, ProgramWidgetContent>;
  /** For a day that is not in the list: the app was not opened for long. */
  fallback: ProgramWidgetContent;
  /** Text size of the phone. The text must fit its tile at any size. */
  fontScale: number;
  colors: { light: ProgramWidgetColors; dark: ProgramWidgetColors };
}

/** Must match the name in app.config.js. */
export const PROGRAM_WIDGET_NAME = "ProgramWidget";

const colorsOf = (theme: "light" | "dark"): ProgramWidgetColors => ({
  ...EMPTY_WIDGET.colors[theme],
  muted: Colors[theme].icon,
  ink: Colors.dark.cardBackground,
  onInk: Colors.light.cardBackground,
  hairline: withAlpha(Colors[theme].text, 0.12),
});

/** What the widget shows before the first data, and after signing out. */
export const EMPTY_PROGRAM_WIDGET: ProgramWidgetProps = {
  days: {},
  fallback: {
    kind: "message",
    title: "Your workout",
    text: "Open Hercule to see what you train today.",
    button: "Open Hercule",
  },
  fontScale: 1,
  colors: { light: colorsOf("light"), dark: colorsOf("dark") },
};
