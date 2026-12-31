import { Colors } from "../constants/Colors";

/*
 * The widget runs apart from the app and can import nothing, so everything it
 * draws with comes in through these props, the colours included.
 *
 * Import with relative paths here and in the widgets: the native build reads
 * these files with a bundler that leaves "@/" imports empty.
 */

export interface TrainingWidgetColors {
  background: string;
  text: string;
  trained: string;
  untrained: string;
}

export interface TrainingWidgetProps {
  /** Days with an exercise, as YYYY-MM-DD. */
  trainedDates: string[];
  /** The emoji or letter of the label on each labelled day, by date. */
  symbols: Record<string, string>;
  streakWeeks: number;
  /** Text size of the phone. Symbols must fit their square at any size. */
  fontScale: number;
  colors: { light: TrainingWidgetColors; dark: TrainingWidgetColors };
}

/** Must match the name in app.config.js. */
export const TRAINING_WIDGET_NAME = "TrainingWidget";

/**
 * Weeks in the grid, this one included. Android draws at most ten children in
 * a row, and both widgets write this number again, as they cannot import it.
 */
export const WIDGET_WEEKS = 10;

const colorsOf = (
  theme: "light" | "dark",
  background: string,
): TrainingWidgetColors => ({
  background,
  text: Colors[theme].text,
  trained: Colors[theme].highlight,
  untrained: Colors[theme].skeleton,
});

/** What the widget shows before the first data, and after signing out. */
export const EMPTY_WIDGET: TrainingWidgetProps = {
  trainedDates: [],
  symbols: {},
  streakWeeks: 0,
  fontScale: 1,
  colors: {
    light: colorsOf("light", Colors.light.background),
    dark: colorsOf("dark", Colors.dark.cardBackground),
  },
};
