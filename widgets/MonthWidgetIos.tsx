import {
  EMPTY_WIDGET,
  MONTH_WIDGET_NAME,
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
  opacity,
  padding,
  strokeBorder,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * The current month as a calendar of the glass squares of TrainingWidgetIos,
 * with the date in each square and the label's emoji below it.
 *
 * Keep the dates and the colours of a day the same as in MonthWidgetAndroid.
 * Everything it uses must be declared inside it: only its body reaches the
 * widget.
 */
const MonthWidget = (
  props: TrainingWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const DAYS = 7;
  const CORNER = 12;
  const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
  const MONTHS = [
    "January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December",
  ];

  const colors = props.colors[environment.colorScheme ?? "light"];
  // A clear or tinted Home Screen paints every colour the same, so there the
  // squares differ in strength instead.
  const isTinted =
    environment.widgetRenderingMode !== undefined &&
    environment.widgetRenderingMode !== "fullColor";
  const now = environment.date ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % DAYS;
  const weeks = Math.ceil((firstWeekday + daysInMonth) / DAYS);
  const pad = (value: number) => String(value).padStart(2, "0");

  const day = (week: number, weekday: number) => {
    const number = week * DAYS + weekday - firstWeekday + 1;
    const isInMonth = number >= 1 && number <= daysInMonth;
    const isComing = number > now.getDate();
    const key = `${year}-${pad(month + 1)}-${pad(number)}`;
    const symbol = isInMonth && !isComing ? props.symbols[key] : undefined;
    const isTrained = props.trainedDates.includes(key);
    const glass = isTrained ? colors.trainedGlass : colors.untrainedGlass;
    const strength = !isTinted ? 1 : isTrained ? 0.6 : 0.15;
    const isEmpty = !isInMonth || isComing;

    return (
      <ZStack key={isInMonth ? key : `empty-${week}-${weekday}`}>
        {/* A shape takes all the room it gets, so the squares fill the grid.
            The coming days keep theirs, invisible. */}
        <RoundedRectangle
          cornerRadius={CORNER}
          modifiers={[
            foregroundStyle(
              isEmpty
                ? colors.panel[1]
                : isTinted
                  ? colors.text
                  : {
                      type: "linearGradient",
                      colors: glass.fill,
                      startPoint: { x: 0.5, y: 0 },
                      endPoint: { x: 0.5, y: 0.6 },
                    },
            ),
            strokeBorder({
              content: {
                type: "linearGradient",
                colors: glass.rim,
                startPoint: { x: 0, y: 0 },
                endPoint: { x: 1, y: 1 },
              },
              style: { lineWidth: 0.75 },
              shape: "roundedRectangle",
              cornerRadius: CORNER,
            }),
            padding({ all: 2 }),
            opacity(isEmpty ? 0 : strength),
          ]}
        />
        {isInMonth ? (
          <VStack spacing={0}>
            <Text
              modifiers={[
                font({ size: symbol ? 10 : 14, weight: "medium" }),
                foregroundStyle(colors.text),
                opacity(isComing ? 0.5 : 1),
              ]}
            >
              {String(number)}
            </Text>
            {symbol ? (
              <Text
                modifiers={[font({ size: 16 }), foregroundStyle(colors.text)]}
              >
                {symbol}
              </Text>
            ) : null}
          </VStack>
        ) : null}
      </ZStack>
    );
  };

  return (
    <VStack
      spacing={0}
      modifiers={[
        padding({ all: 12 }),
        containerBackground(
          {
            type: "linearGradient",
            colors: colors.panel,
            startPoint: { x: 0.5, y: 0 },
            endPoint: { x: 0.5, y: 1 },
          },
          "widget",
        ),
        widgetURL("fitnesschronicle://calendar"),
      ]}
    >
      <HStack modifiers={[padding({ horizontal: 4 })]}>
        <Text
          modifiers={[
            font({ size: 17, weight: "bold" }),
            foregroundStyle(colors.text),
          ]}
        >
          {`${MONTHS[month]} ${year}`}
        </Text>
        <Spacer />
      </HStack>
      {/* The weekdays are a row of the grid, so that they stay above it. */}
      <HStack
        spacing={0}
        modifiers={[
          aspectRatio({ ratio: DAYS / (weeks + 1), contentMode: "fit" }),
        ]}
      >
        {WEEKDAYS.map((letter, weekday) => (
          <VStack key={weekday} spacing={0}>
            <ZStack>
              <RoundedRectangle
                modifiers={[foregroundStyle(colors.panel[1]), opacity(0)]}
              />
              <Text
                modifiers={[
                  font({ size: 12, weight: "semibold" }),
                  foregroundStyle(colors.text),
                  opacity(0.6),
                ]}
              >
                {letter}
              </Text>
            </ZStack>
            {Array.from({ length: weeks }, (_, week) => day(week, weekday))}
          </VStack>
        ))}
      </HStack>
    </VStack>
  );
};

export default createWidget(MONTH_WIDGET_NAME, MonthWidget, EMPTY_WIDGET);
