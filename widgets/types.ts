import { Colors } from "../constants/Colors";

/*
 * The widget runs apart from the app and can import nothing, so everything it
 * draws with comes in through these props, the colours included.
 *
 * Import with relative paths here and in the widgets: the native build reads
 * these files with a bundler that leaves "@/" imports empty.
 */

export interface TrainingWidgetColors {
  /** The iPhone's panel, from top to bottom. */
  panel: string[];
  /** Android's panel. The wallpaper shows through it. */
  glass: string;
  text: string;
  trained: string;
  untrained: string;
  /**
   * Opacity of a day without an exercise. Apart from its colour, because
   * Android ignores the opacity of a colour that tints an image.
   */
  untrainedStrength: number;
  /** Light falling on a square, from top to bottom. */
  sheen: string[];
  /** Light caught by the edge of a square, from corner to corner. */
  rim: string[];
  /** How much of the sheen and rim a day without an exercise gets. */
  untrainedLight: number;
}

export interface TrainingWidgetProps {
  /** Days with an exercise, as YYYY-MM-DD. */
  trainedDates: string[];
  /** The emoji or letter of the label on each labelled day, by date. */
  symbols: Record<string, string>;
  /** Text size of the phone. Symbols must fit their square at any size. */
  fontScale: number;
  colors: { light: TrainingWidgetColors; dark: TrainingWidgetColors };
}

/** Must match the name in app.config.js. */
export const TRAINING_WIDGET_NAME = "TrainingWidget";

/**
 * The most weeks the grid shows, this one included. Both layouts write this
 * number again, as they cannot import it.
 */
export const WIDGET_WEEKS = 15;

/** The colour with an opacity from 0 to 1. */
const withAlpha = (color: string, alpha: number): string =>
  `${color.slice(0, 7)}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase()}`;

const WHITE = Colors.light.cardBackground;

const colorsOf = (
  theme: "light" | "dark",
  panel: string[],
  untrainedLight: number,
): TrainingWidgetColors => ({
  panel,
  glass: withAlpha(panel[1], 0.86),
  text: Colors[theme].text,
  trained: Colors[theme].highlight,
  untrained: Colors[theme].text,
  untrainedStrength: 0.09,
  // Android draws the same light with plugins/android/withWidgetGlass.js.
  sheen: [withAlpha(WHITE, 0.34), withAlpha(WHITE, 0)],
  rim: [withAlpha(WHITE, 0.75), withAlpha(WHITE, 0.08), withAlpha(WHITE, 0.4)],
  untrainedLight,
});

/** What the widget shows before the first data, and after signing out. */
export const EMPTY_WIDGET: TrainingWidgetProps = {
  trainedDates: [],
  symbols: {},
  fontScale: 1,
  colors: {
    light: colorsOf(
      "light",
      [Colors.light.cardBackground, Colors.light.background],
      0.5,
    ),
    dark: colorsOf(
      "dark",
      [Colors.dark.skeleton, Colors.dark.cardBackground],
      0.25,
    ),
  },
};
