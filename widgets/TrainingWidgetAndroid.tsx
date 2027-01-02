import {
  EMPTY_WIDGET,
  TRAINING_WIDGET_NAME,
  type TrainingWidgetProps,
} from "./types";
import { Box, Column, Image, Row, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  fillMaxSize,
  openURL,
  size,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The last weeks as a grid of small glass squares, one column per week. Android
 * cannot blur what is behind a widget, so the panel only lets it show through.
 *
 * Keep the dates and the colours of a day the same as in TrainingWidgetIos.
 * Everything it uses must be declared inside it: only its body reaches the
 * widget.
 */
export const TrainingWidget = (
  props: TrainingWidgetProps,
  // In dp, from plugins/android/withWidgetSize.js.
  environment: WidgetEnvironment & {
    widgetSize?: { width: number; height: number };
  },
) => {
  "widget";
  const DAYS = 7;
  const EDGE = 6;
  const MAX_WEEKS = 15;
  // Android draws no more children than this in a row.
  const MAX_CHILDREN = 10;

  // As many weeks as fill the width with squares of the full height. Without a
  // size it falls back to one that fits every phone.
  const { width: fullWidth, height: fullHeight } = environment.widgetSize ?? {
    width: 310,
    height: 175,
  };
  // The small widget is narrower than the large one can be made.
  const MIN_WEEKS = fullWidth < 250 ? 4 : 10;
  const gridWidth = fullWidth - 2 * EDGE;
  const gridHeight = fullHeight - 2 * EDGE;
  const weeks = Math.min(
    MAX_WEEKS,
    Math.max(MIN_WEEKS, Math.round((gridWidth * DAYS) / gridHeight)),
  );
  const slot = Math.max(
    1,
    Math.floor(Math.min(gridWidth / weeks, gridHeight / DAYS)),
  );
  const side = Math.max(1, slot - 3);

  const colors = props.colors[environment.colorScheme ?? "light"];
  const now = environment.date ?? new Date();
  const daysSinceMonday = (now.getDay() + 6) % DAYS;
  const pad = (value: number) => String(value).padStart(2, "0");

  const day = (week: number, weekday: number) => {
    const fromToday =
      weekday - daysSinceMonday - (weeks - 1 - week) * DAYS;
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + fromToday,
    );
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const symbol = props.symbols[key];
    const isTrained = props.trainedDates.includes(key);

    return (
      <Box
        key={key}
        contentAlignment="center"
        modifiers={[size(slot, slot)]}
      >
        {fromToday > 0 ? null : (
          <Image
            source={{ uri: "training_widget_square" }}
            tint={isTrained ? colors.trained : colors.untrained}
            alpha={isTrained ? 1 : colors.untrainedStrength}
            modifiers={[size(side, side)]}
          />
        )}
        {fromToday > 0 ? null : (
          <Image
            source={{ uri: "training_widget_square_light" }}
            alpha={isTrained ? 1 : colors.untrainedLight}
            modifiers={[size(side, side)]}
          />
        )}
        {symbol && fromToday <= 0 ? (
          <Text
            color={colors.text}
            maxLines={1}
            style={{
              fontSize: (side * 0.62) / props.fontScale,
              textAlign: "center",
            }}
          >
            {symbol}
          </Text>
        ) : null}
      </Box>
    );
  };

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background(colors.glass),
        openURL("fitnesschronicle://calendar"),
      ]}
    >
      <Image
        source={{ uri: "training_widget_panel_light" }}
        contentScale="fillBounds"
        modifiers={[fillMaxSize()]}
      />
      <Row>
        {[0, MAX_CHILDREN].map((start) => (
          <Row key={start}>
            {Array.from(
              { length: Math.min(MAX_CHILDREN, Math.max(0, weeks - start)) },
              (_, i) => (
                <Column key={start + i}>
                  {Array.from({ length: DAYS }, (_day, weekday) =>
                    day(start + i, weekday),
                  )}
                </Column>
              ),
            )}
          </Row>
        ))}
      </Row>
    </Box>
  );
};

export default createWidget(TRAINING_WIDGET_NAME, TrainingWidget, EMPTY_WIDGET);
