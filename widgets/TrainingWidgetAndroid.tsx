import {
  EMPTY_WIDGET,
  TRAINING_WIDGET_NAME,
  type TrainingWidgetProps,
} from "./types";
import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  padding,
  size,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The last weeks as a grid, one column per week, next to the streak.
 *
 * Keep the dates and the colours of a day the same as in TrainingWidgetIos.
 * Everything it uses must be declared inside it: only its body reaches the
 * widget.
 */
const TrainingWidget = (
  props: TrainingWidgetProps,
  // In dp, from plugins/android/withWidgetSize.js.
  environment: WidgetEnvironment & {
    widgetSize?: { width: number; height: number };
  },
) => {
  "widget";
  const WEEKS = 10;
  const DAYS = 7;
  const EDGE = 6;
  const STREAK_WIDTH = 72;

  // The grid takes all the room that the edges and the streak leave. Without a
  // size it falls back to one that fits every phone.
  const { width: fullWidth, height: fullHeight } = environment.widgetSize ?? {
    width: 310,
    height: 175,
  };
  const slot = Math.max(
    1,
    Math.floor(
      Math.min(
        (fullWidth - 2 * EDGE - STREAK_WIDTH) / WEEKS,
        (fullHeight - 2 * EDGE) / DAYS,
      ),
    ),
  );
  const side = Math.max(1, slot - 3);
  const gap = Math.max(
    0,
    fullWidth - 2 * EDGE - STREAK_WIDTH - WEEKS * slot,
  );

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

    const content = symbol ? (
      <Text
        color={colors.text}
        maxLines={1}
        style={{ fontSize: (side * 0.62) / props.fontScale, textAlign: "center" }}
      >
        {symbol}
      </Text>
    ) : null;

    return (
      <Box
        key={key}
        contentAlignment="center"
        modifiers={[size(slot, slot)]}
      >
        {fromToday > 0 ? null : (
          <Box
            contentAlignment="center"
            modifiers={[size(side, side), background(color), cornerRadius(4)]}
          >
            {content}
          </Box>
        )}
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
        <Column modifiers={[width(STREAK_WIDTH), padding(8, 0, 0, 0)]}>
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
        <Spacer modifiers={[width(gap)]} />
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
