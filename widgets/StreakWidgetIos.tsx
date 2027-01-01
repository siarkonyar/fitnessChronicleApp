import {
  EMPTY_STREAK_WIDGET,
  STREAK_WIDGET_NAME,
  type StreakWidgetProps,
} from "./types";
import { Text, VStack } from "@expo/ui/swift-ui";
import {
  containerBackground,
  font,
  foregroundStyle,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The streak alone. Keep it like StreakWidgetAndroid, and declare everything
 * it uses inside it: only its body reaches the widget.
 */
const StreakWidget = (
  props: StreakWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const colors = props.colors[environment.colorScheme ?? "light"];
  // Three digits must fit the same width.
  const streakSize = props.streakWeeks > 99 ? 62 : 80;

  return (
    <VStack
      spacing={0}
      modifiers={[
        containerBackground(colors.background, "widget"),
        widgetURL("fitnesschronicle://"),
      ]}
    >
      <Text
        modifiers={[
          font({ size: streakSize, weight: "heavy" }),
          foregroundStyle(colors.trained),
        ]}
      >
        {String(props.streakWeeks)}
      </Text>
      <Text modifiers={[font({ size: 15 }), foregroundStyle(colors.text)]}>
        {props.streakWeeks === 1 ? "week in a row" : "weeks in a row"}
      </Text>
    </VStack>
  );
};

export default createWidget(
  STREAK_WIDGET_NAME,
  StreakWidget,
  EMPTY_STREAK_WIDGET,
);
