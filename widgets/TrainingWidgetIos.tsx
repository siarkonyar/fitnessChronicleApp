import {
  EMPTY_WIDGET,
  TRAINING_WIDGET_NAME,
  type TrainingWidgetProps,
} from "./types";
import {
  HStack,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  layoutPriority,
  opacity,
  padding,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The last weeks as a grid, one column per week, next to the streak.
 *
 * Keep the dates and the colours of a day the same as in
 * TrainingWidgetAndroid. Everything it uses must be declared inside it: only
 * its body reaches the widget.
 */
const TrainingWidget = (
  props: TrainingWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const WEEKS = 10;
  const DAYS = 7;

  const colors = props.colors[environment.colorScheme ?? "light"];
  // A tinted Home Screen paints every colour the same, so there the squares
  // differ in strength instead.
  const isTinted =
    environment.widgetRenderingMode !== undefined &&
    environment.widgetRenderingMode !== "fullColor";
  const now = environment.date ?? new Date();
  const daysSinceMonday = (now.getDay() + 6) % DAYS;
  const pad = (value: number) => String(value).padStart(2, "0");

  // Three digits must fit the same column.
  const streakSize = props.streakWeeks > 99 ? 32 : 44;

  const day = (week: number, weekday: number) => {
    const fromToday =
      weekday - daysSinceMonday - (WEEKS - 1 - week) * DAYS;
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + fromToday,
    );
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const symbol = props.symbols[key];
    const isTrained = props.trainedDates.includes(key);
    const strength = !isTinted ? 1 : isTrained ? 0.6 : 0.2;

    return (
      <ZStack key={key}>
        {/* A shape takes all the room it gets, so the squares fill the grid.
            The coming days keep theirs, invisible. */}
        <RoundedRectangle
          cornerRadius={4}
          modifiers={[
            foregroundStyle(
              fromToday > 0
                ? colors.background
                : isTrained
                  ? colors.trained
                  : colors.untrained,
            ),
            padding({ all: 1.5 }),
            opacity(fromToday > 0 ? 0 : strength),
          ]}
        />
        {symbol && fromToday <= 0 ? (
          <Text
            modifiers={[font({ size: 11 }), foregroundStyle(colors.text)]}
          >
            {symbol}
          </Text>
        ) : null}
      </ZStack>
    );
  };

  return (
    <HStack
      spacing={0}
      modifiers={[
        padding({ all: 6 }),
        containerBackground(colors.background, "widget"),
        widgetURL("fitnesschronicle://calendar"),
      ]}
    >
      <VStack
        alignment="leading"
        modifiers={[
          padding({ leading: 8 }),
          frame({ width: 76, alignment: "leading" }),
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
        <Text modifiers={[font({ size: 13 }), foregroundStyle(colors.text)]}>
          {props.streakWeeks === 1 ? "week\nin a row" : "weeks\nin a row"}
        </Text>
      </VStack>
      <Spacer minLength={0} />
      <HStack
        spacing={0}
        modifiers={[
          aspectRatio({ ratio: WEEKS / DAYS, contentMode: "fit" }),
          layoutPriority(1),
        ]}
      >
        {Array.from({ length: WEEKS }, (_, week) => (
          <VStack key={week} spacing={0}>
            {Array.from({ length: DAYS }, (_day, weekday) =>
              day(week, weekday),
            )}
          </VStack>
        ))}
      </HStack>
    </HStack>
  );
};

export default createWidget(TRAINING_WIDGET_NAME, TrainingWidget, EMPTY_WIDGET);
