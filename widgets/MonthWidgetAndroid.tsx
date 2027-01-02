import {
  EMPTY_WIDGET,
  MONTH_WIDGET_NAME,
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
 * The current month as a calendar of the glass squares of
 * TrainingWidgetAndroid, with the date in each square and the label's emoji
 * below it.
 *
 * Keep the dates and the colours of a day the same as in MonthWidgetIos.
 * Everything it uses must be declared inside it: only its body reaches the
 * widget.
 */
const MonthWidget = (
  props: TrainingWidgetProps,
  // In dp, from plugins/android/withWidgetSize.js.
  environment: WidgetEnvironment & {
    widgetSize?: { width: number; height: number };
  },
) => {
  "widget";
  const DAYS = 7;
  const EDGE = 10;
  const TITLE_HEIGHT = 28;
  const WEEKDAYS_HEIGHT = 20;
  const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
  const MONTHS = [
    "January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December",
  ];

  const colors = props.colors[environment.colorScheme ?? "light"];
  const now = environment.date ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % DAYS;
  const weeks = Math.ceil((firstWeekday + daysInMonth) / DAYS);
  const pad = (value: number) => String(value).padStart(2, "0");

  // Without a size it falls back to one that fits every phone.
  const { width, height } = environment.widgetSize ?? {
    width: 310,
    height: 310,
  };
  const gridHeight = height - 2 * EDGE - TITLE_HEIGHT - WEEKDAYS_HEIGHT;
  const slot = Math.max(
    1,
    Math.floor(Math.min((width - 2 * EDGE) / DAYS, gridHeight / weeks)),
  );
  const side = Math.max(1, slot - 4);

  const label = (
    text: string,
    fontSize: number,
    fontWeight: "400" | "500" | "700" = "500",
  ) => (
    <Text
      color={colors.text}
      maxLines={1}
      style={{
        fontSize: fontSize / props.fontScale,
        fontWeight,
        textAlign: "center",
      }}
    >
      {text}
    </Text>
  );

  const day = (week: number, weekday: number) => {
    const number = week * DAYS + weekday - firstWeekday + 1;
    const isInMonth = number >= 1 && number <= daysInMonth;
    const isPast = isInMonth && number <= now.getDate();
    const key = `${year}-${pad(month + 1)}-${pad(number)}`;
    const symbol = isPast ? props.symbols[key] : undefined;
    const isTrained = props.trainedDates.includes(key);

    return (
      <Box
        key={isInMonth ? key : `empty-${week}-${weekday}`}
        contentAlignment="center"
        modifiers={[size(slot, slot)]}
      >
        {isPast ? (
          <Image
            source={{ uri: "training_widget_square" }}
            tint={isTrained ? colors.trained : colors.untrained}
            alpha={isTrained ? 1 : colors.untrainedStrength}
            modifiers={[size(side, side)]}
          />
        ) : null}
        {isPast ? (
          <Image
            source={{ uri: "training_widget_square_light" }}
            alpha={isTrained ? 1 : colors.untrainedLight}
            modifiers={[size(side, side)]}
          />
        ) : null}
        {isInMonth ? (
          <Column horizontalAlignment="center">
            {label(
              String(number),
              side * (symbol ? 0.23 : 0.34),
              isPast ? "500" : "400",
            )}
            {symbol ? label(symbol, side * 0.38) : null}
          </Column>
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
      <Column>
        <Box
          contentAlignment="centerStart"
          modifiers={[size(slot * DAYS, TITLE_HEIGHT)]}
        >
          {label(` ${MONTHS[month]} ${year}`, 17, "700")}
        </Box>
        <Row>
          {WEEKDAYS.map((letter, weekday) => (
            <Column key={weekday}>
              <Box
                contentAlignment="center"
                modifiers={[size(slot, WEEKDAYS_HEIGHT)]}
              >
                {label(letter, 12)}
              </Box>
              {Array.from({ length: weeks }, (_, week) => day(week, weekday))}
            </Column>
          ))}
        </Row>
      </Column>
    </Box>
  );
};

export default createWidget(MONTH_WIDGET_NAME, MonthWidget, EMPTY_WIDGET);
