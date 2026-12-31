import {
  EMPTY_WIDGET,
  TRAINING_WIDGET_NAME,
  type TrainingWidgetProps,
} from "./types";
import { Box, Column, Row, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  size,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The last weeks as a grid, one column per week, next to the streak.
 *
 * Keep the dates and the colours of a day the same as in TrainingWidgetIos.
 * Everything it uses must be declared inside it: only its body reaches the
 * widget. Android has no borders here, so today's ring is a larger square
 * behind the day.
 */
const TrainingWidget = (
  props: TrainingWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const WEEKS = 10;
  const DAYS = 7;
  const SLOT = 21;
  const SQUARE = 18;

  const colors = props.colors[environment.colorScheme ?? "light"];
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
    const color = props.trainedDates.includes(key)
      ? colors.trained
      : colors.untrained;

    const square = (side: number, fill: string, children?: React.ReactNode) => (
      <Box
        contentAlignment="center"
        modifiers={[size(side, side), background(fill), cornerRadius(4)]}
      >
        {children}
      </Box>
    );
    const content = symbol ? (
      <Text
        color={colors.text}
        maxLines={1}
        style={{ fontSize: 11 / props.fontScale, textAlign: "center" }}
      >
        {symbol}
      </Text>
    ) : null;

    return (
      <Box
        key={key}
        contentAlignment="center"
        modifiers={[size(SLOT, SLOT)]}
      >
        {fromToday > 0
          ? null
          : fromToday === 0
            ? square(
                SLOT,
                colors.trained,
                square(
                  SLOT - 3,
                  colors.background,
                  square(SQUARE - 3, color, content),
                ),
              )
            : square(SQUARE, color, content)}
      </Box>
    );
  };

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background(colors.background),
        openURL("fitnesschronicle://calendar"),
      ]}
    >
      <Row verticalAlignment="center">
        <Column modifiers={[width(72)]}>
          <Text
            color={colors.trained}
            maxLines={1}
            style={{ fontSize: streakSize / props.fontScale, fontWeight: "bold" }}
          >
            {String(props.streakWeeks)}
          </Text>
          <Text
            color={colors.text}
            style={{ fontSize: 13 / props.fontScale }}
          >
            {props.streakWeeks === 1 ? "week\nin a row" : "weeks\nin a row"}
          </Text>
        </Column>
        <Row>
          {Array.from({ length: WEEKS }, (_, week) => (
            <Column key={week}>
              {Array.from({ length: DAYS }, (_day, weekday) =>
                day(week, weekday),
              )}
            </Column>
          ))}
        </Row>
      </Row>
    </Box>
  );
};

export default createWidget(TRAINING_WIDGET_NAME, TrainingWidget, EMPTY_WIDGET);
