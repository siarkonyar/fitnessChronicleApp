import type { ProgramWidgetProps } from "@/widgets/programTypes";
import type { TrainingWidgetProps } from "@/widgets/types";
import { requireOptionalNativeModule } from "expo";
import type { Widget } from "expo-widgets";
import { Platform } from "react-native";

/** The iPhone moves a widget to the next day this often without the app. */
const DAYS_AHEAD = 6;

/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The grid of weeks, which needs a widget for each size on Android, and the
 * month.
 */
const loadTrainingWidgets = (): Widget<TrainingWidgetProps>[] =>
  Platform.OS === "ios"
    ? [
        require("@/widgets/TrainingWidgetIos").default,
        require("@/widgets/MonthWidgetIos").default,
      ]
    : [
        require("@/widgets/TrainingWidgetAndroid").default,
        require("@/widgets/TrainingWidgetSmallAndroid").default,
        require("@/widgets/MonthWidgetAndroid").default,
      ];

const loadProgramWidgets = (): Widget<ProgramWidgetProps>[] => [
  Platform.OS === "ios"
    ? require("@/widgets/ProgramWidgetIos").default
    : require("@/widgets/ProgramWidgetAndroid").default,
];
/* eslint-enable @typescript-eslint/no-require-imports */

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
 * Puts the content on the Home Screen. Android draws its widgets again every
 * hour (plugins/android/withWidgetRefresh.js), an iPhone at the given times.
 *
 * The widgets are an extra, so a failure is reported and never stops the app.
 */
function show<Props extends object>(
  load: () => Widget<Props>[],
  props: Props,
): void {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  try {
    // Importing a widget fails in a build made before expo-widgets was added.
    if (!requireOptionalNativeModule("ExpoWidgets")) return;
    for (const widget of load()) {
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

/** Updates the widgets with the user's days. */
export const showInWidget = (props: TrainingWidgetProps): void =>
  show(loadTrainingWidgets, props);

/** Updates the widget with today's workout. */
export const showInProgramWidget = (props: ProgramWidgetProps): void =>
  show(loadProgramWidgets, props);
