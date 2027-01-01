import {
  EMPTY_STREAK_WIDGET,
  STREAK_WIDGET_NAME,
  type StreakWidgetProps,
} from "./types";
import { Box, Column, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  fillMaxSize,
  openURL,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The streak alone. Keep it like StreakWidgetIos, and declare everything it
 * uses inside it: only its body reaches the widget.
 */
const StreakWidget = (
  props: StreakWidgetProps,
  // In dp, from plugins/android/withWidgetSize.js.
  environment: WidgetEnvironment & {
    widgetSize?: { width: number; height: number };
  },
) => {
  "widget";
  const { width, height } = environment.widgetSize ?? {
    width: 150,
    height: 150,
  };
  const colors = props.colors[environment.colorScheme ?? "light"];
  const room = Math.min(width, height);
  // Three digits must fit the same width.
  const streakSize = room * (props.streakWeeks > 99 ? 0.4 : 0.52);

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background(colors.background),
        openURL("fitnesschronicle://"),
      ]}
    >
      <Column horizontalAlignment="center">
        <Text
          color={colors.trained}
          maxLines={1}
          style={{ fontSize: streakSize / props.fontScale, fontWeight: "bold" }}
        >
          {String(props.streakWeeks)}
        </Text>
        <Text
          color={colors.text}
          maxLines={1}
          style={{ fontSize: (room * 0.1) / props.fontScale }}
        >
          {props.streakWeeks === 1 ? "week in a row" : "weeks in a row"}
        </Text>
      </Column>
    </Box>
  );
};

export default createWidget(
  STREAK_WIDGET_NAME,
  StreakWidget,
  EMPTY_STREAK_WIDGET,
);
