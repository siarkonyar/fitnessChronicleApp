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

interface SharedWidgetProps {
  /** Text size of the phone. Text must fit its place at any size. */
  fontScale: number;
  colors: { light: TrainingWidgetColors; dark: TrainingWidgetColors };
}

export interface StreakWidgetProps extends SharedWidgetProps {
  streakWeeks: number;
}

export interface TrainingWidgetProps extends SharedWidgetProps {
  /** Days with an exercise, as YYYY-MM-DD. */
  trainedDates: string[];
  /** The emoji or letter of the label on each labelled day, by date. */
  symbols: Record<string, string>;
}

/** What the app sends to all its widgets. */
export type WidgetData = TrainingWidgetProps & StreakWidgetProps;

/** Must match the names in app.config.js. */
export const TRAINING_WIDGET_NAME = "TrainingWidget";
export const STREAK_WIDGET_NAME = "StreakWidget";

/**
 * The most weeks the grid shows, this one included. Both layouts write this
 * number again, as they cannot import it.
 */
export const WIDGET_WEEKS = 15;

const colorsOf = (
  theme: "light" | "dark",
  background: string,
): TrainingWidgetColors => ({
  background,
  text: Colors[theme].text,
  trained: Colors[theme].highlight,
  untrained: Colors[theme].skeleton,
});

const SHARED: SharedWidgetProps = {
  fontScale: 1,
  colors: {
    light: colorsOf("light", Colors.light.background),
    dark: colorsOf("dark", Colors.dark.cardBackground),
  },
};

/** What the widgets show before the first data, and after signing out. */
export const EMPTY_TRAINING_WIDGET: TrainingWidgetProps = {
  ...SHARED,
  trainedDates: [],
  symbols: {},
};
export const EMPTY_STREAK_WIDGET: StreakWidgetProps = {
  ...SHARED,
  streakWeeks: 0,
};
export const EMPTY_WIDGETS: WidgetData = {
  ...EMPTY_TRAINING_WIDGET,
  ...EMPTY_STREAK_WIDGET,
};
