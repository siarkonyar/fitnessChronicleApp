import type { TrainingWidgetProps } from "@/widgets/types";
import { requireOptionalNativeModule } from "expo";
import type { Widget } from "expo-widgets";
import { Platform } from "react-native";

/** The iPhone moves the grid to the next day this often without the app. */
const DAYS_AHEAD = 6;

/**
 * The grid of weeks, which needs a widget for each size on Android, and the
 * month. None in a build made before expo-widgets was added: importing them
 * fails there.
 */
const loadWidgets = (): Widget<TrainingWidgetProps>[] => {
  if (!requireOptionalNativeModule("ExpoWidgets")) return [];
  /* eslint-disable @typescript-eslint/no-require-imports */
  if (Platform.OS === "ios") {
    return [
      require("@/widgets/TrainingWidgetIos").default,
      require("@/widgets/MonthWidgetIos").default,
    ];
  }
  if (Platform.OS === "android") {
    return [
      require("@/widgets/TrainingWidgetAndroid").default,
      require("@/widgets/TrainingWidgetSmallAndroid").default,
      require("@/widgets/MonthWidgetAndroid").default,
    ];
  }
  /* eslint-enable @typescript-eslint/no-require-imports */
  return [];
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
 * Puts these days on the Home Screen. Android draws its widgets again every
 * hour (plugins/android/withWidgetRefresh.js), an iPhone at the given times.
 *
 * The widget is an extra, so a failure is reported and never stops the app.
 */
export function showInWidget(props: TrainingWidgetProps): void {
  try {
    for (const widget of loadWidgets()) {
      if (Platform.OS === "ios") {
        widget.updateTimeline(
          refreshTimes(new Date()).map((date) => ({ date, props })),
        );
      } else {
        widget.updateSnapshot(props);
      }
    }
  } catch (error) {
    console.error("Could not update the Home Screen widget:", error);
  }
}
