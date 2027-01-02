import {
  EMPTY_WIDGET,
  TRAINING_WIDGET_NAME,
  type TrainingWidgetProps,
} from "./types";
import {
  HStack,
  RoundedRectangle,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  opacity,
  padding,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The last weeks as a grid like GitHub's, one column per week. A labelled day
 * shows its emoji alone, any other day a flat square.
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
  const WEEKS = 15;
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
    const isHidden = fromToday > 0 || !!symbol;
    const strength = !isTinted ? 1 : isTrained ? 0.6 : 0.2;

    return (
      <ZStack key={key}>
        {/* A shape takes all the room it gets, so the squares fill the grid.
            Labelled and coming days keep theirs, invisible. */}
        <RoundedRectangle
          cornerRadius={3.5}
          modifiers={[
            foregroundStyle(
              isHidden
                ? colors.background
                : isTrained
                  ? colors.trained
                  : colors.untrained,
            ),
            padding({ all: 2 }),
            opacity(isHidden ? 0 : strength),
          ]}
        />
        {symbol && fromToday <= 0 ? (
          <Text
            modifiers={[font({ size: 14 }), foregroundStyle(colors.text)]}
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
        aspectRatio({ ratio: WEEKS / DAYS, contentMode: "fit" }),
        padding({ all: 6 }),
        containerBackground(colors.background, "widget"),
        widgetURL("fitnesschronicle://calendar"),
      ]}
    >
      {Array.from({ length: WEEKS }, (_, week) => (
        <VStack key={week} spacing={0}>
          {Array.from({ length: DAYS }, (_day, weekday) => day(week, weekday))}
        </VStack>
      ))}
    </HStack>
  );
};

export default createWidget(TRAINING_WIDGET_NAME, TrainingWidget, EMPTY_WIDGET);
