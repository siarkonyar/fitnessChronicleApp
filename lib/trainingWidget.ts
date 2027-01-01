import type {
  StreakWidgetProps,
  TrainingWidgetProps,
  WidgetData,
} from "@/widgets/types";
import { requireOptionalNativeModule } from "expo";
import type { Widget } from "expo-widgets";
import { Platform } from "react-native";

/** The iPhone moves the grid to the next day this often without the app. */
const DAYS_AHEAD = 14;

interface Widgets {
  training: Widget<TrainingWidgetProps>;
  streak: Widget<StreakWidgetProps>;
}

/** Null in a build made before the widgets were added: importing fails there. */
const loadWidgets = (): Widgets | null => {
  if (!requireOptionalNativeModule("ExpoWidgets")) return null;
  /* eslint-disable @typescript-eslint/no-require-imports */
  if (Platform.OS === "ios") {
    return {
      training: require("@/widgets/TrainingWidgetIos").default,
      streak: require("@/widgets/StreakWidgetIos").default,
    };
  }
  if (Platform.OS === "android") {
    return {
      training: require("@/widgets/TrainingWidgetAndroid").default,
      streak: require("@/widgets/StreakWidgetAndroid").default,
    };
  }
  /* eslint-enable @typescript-eslint/no-require-imports */
  return null;
};

/** Now, and the start of each of the next days. */
export const refreshTimes = (now: Date): Date[] => [
  now,
  ...Array.from(
    { length: DAYS_AHEAD },
    (_, i) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + i + 1),
  ),
];

/**
 * Puts these days and the streak on the Home Screen. Android draws its widgets
 * again every hour (plugins/android/withWidgetRefresh.js), an iPhone the grid
 * at the given times.
 *
 * The widgets are an extra, so a failure is reported and never stops the app.
 */
export function showInWidgets(data: WidgetData): void {
  const { trainedDates, symbols, streakWeeks, ...shared } = data;
  const days: TrainingWidgetProps = { ...shared, trainedDates, symbols };
  try {
    const widgets = loadWidgets();
    if (!widgets) return;
    widgets.streak.updateSnapshot({ ...shared, streakWeeks });
    if (Platform.OS === "ios") {
      widgets.training.updateTimeline(
        refreshTimes(new Date()).map((date) => ({ date, props: days })),
      );
    } else {
      widgets.training.updateSnapshot(days);
    }
  } catch (error) {
    console.error("Could not update the Home Screen widgets:", error);
  }
}
