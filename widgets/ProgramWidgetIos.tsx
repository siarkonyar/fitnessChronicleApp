import {
  EMPTY_PROGRAM_WIDGET,
  PROGRAM_WIDGET_NAME,
  type DatedWorkout,
  type ProgramWidgetContent,
  type ProgramWidgetProps,
  type WidgetExercise,
} from "./programTypes";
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
  lineLimit,
  minimumScaleFactor,
  opacity,
  padding,
  scaleEffect,
  strokeBorder,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * Today's workout of the followed program on an orange tile, with the next two
 * days beside it; a moon of glass squares on a rest day. Without a program it
 * shows the latest workouts.
 *
 * Keep it the same as ProgramWidgetAndroid. Everything it uses must be declared
 * inside it: only its body reaches the widget.
 */
const ProgramWidget = (
  props: ProgramWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const MAX_EXERCISES = 6;
  const MAX_LINES = 5;
  const SIDE_WIDTH = 116;
  const TILE_CORNER = 18;
  // A crescent: each digit is the size of a square in tenths of its place, and
  // each letter a star. The same as in plugins/android/withWidgetGlass.js.
  const MOON = [
    "...674......",
    "..89.....c..",
    ".897........",
    "6995...a....",
    "8994......b.",
    "9996..d.....",
    "9998........",
    "89996.......",
    "699997....66",
    ".8999998898.",
    "..89999998..",
    "...689986...",
  ];
  const STARS: Record<string, number> = { a: 0.55, b: 0.41, c: 0.34, d: 0.27 };

  const colors = props.colors[environment.colorScheme ?? "light"];
  // A clear or tinted Home Screen paints every colour the same, so there the
  // tiles differ in strength instead.
  const isTinted =
    environment.widgetRenderingMode !== undefined &&
    environment.widgetRenderingMode !== "fullColor";
  const now = environment.date ?? new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const content: ProgramWidgetContent = props.days[today] ?? props.fallback;
  const ink = isTinted ? colors.text : colors.ink;

  const text = (
    value: string,
    size: number,
    weight: "regular" | "medium" | "semibold" | "bold" = "regular",
    color: string = colors.text,
    lines = 1,
  ) => (
    <Text
      modifiers={[
        font({ size, weight }),
        foregroundStyle(color),
        lineLimit(lines),
        minimumScaleFactor(0.75),
      ]}
    >
      {value}
    </Text>
  );

  const glass = (isOrange: boolean, corner: number, strength: number) => {
    const look = isOrange ? colors.trainedGlass : colors.untrainedGlass;
    return (
      <RoundedRectangle
        cornerRadius={corner}
        modifiers={[
          foregroundStyle(
            isTinted
              ? colors.text
              : {
                  type: "linearGradient",
                  colors: look.fill,
                  startPoint: { x: 0.5, y: 0 },
                  endPoint: { x: 0.5, y: 0.6 },
                },
          ),
          strokeBorder({
            content: {
              type: "linearGradient",
              colors: look.rim,
              startPoint: { x: 0, y: 0 },
              endPoint: { x: 1, y: 1 },
            },
            style: { lineWidth: 0.75 },
            shape: "roundedRectangle",
            cornerRadius: corner,
          }),
          opacity(isTinted ? strength : 1),
        ]}
      />
    );
  };

  // The shape takes all the room there is, and the content lies on it.
  const tile = (
    isOrange: boolean,
    edge: number,
    children: React.ReactNode,
  ) => (
    <ZStack>
      {glass(isOrange, TILE_CORNER, isOrange ? 0.3 : 0.12)}
      <VStack
        alignment="leading"
        spacing={0}
        modifiers={[padding({ all: edge })]}
      >
        {children}
      </VStack>
    </ZStack>
  );

  const titleRow = (
    title: string,
    symbol: string,
    size: number,
    color: string,
  ) => (
    <HStack spacing={4}>
      {text(title, size, "bold", color)}
      <Spacer minLength={0} />
      {symbol ? text(symbol, size * 0.9, "regular", color) : null}
    </HStack>
  );

  const more = (count: number) => `+ ${count} more`;

  const workout = (
    title: string,
    symbol: string,
    exercises: WidgetExercise[],
    color: string,
    setsColor: string,
  ) => {
    const isCut = exercises.length > MAX_EXERCISES;
    const shown = exercises.slice(0, isCut ? MAX_EXERCISES - 1 : MAX_EXERCISES);
    return (
      <>
        {titleRow(title, symbol, 26, color)}
        {exercises.length === 0
          ? text("No exercises yet", 13, "medium", setsColor)
          : null}
        {shown.map(({ name, sets }, i) => (
          <VStack key={i} alignment="leading" spacing={0}>
            <Spacer minLength={2} />
            {text(name, 14, "semibold", color)}
            {sets ? text(sets, 12, "medium", setsColor) : null}
          </VStack>
        ))}
        {isCut ? <Spacer minLength={2} /> : null}
        {isCut
          ? text(more(exercises.length - shown.length), 13, "medium", setsColor)
          : null}
        {exercises.length < 4 ? <Spacer minLength={0} /> : null}
      </>
    );
  };

  const sideTile = (day: DatedWorkout) => {
    const isCut = day.exercises.length > MAX_LINES;
    const shown = day.exercises.slice(0, isCut ? MAX_LINES - 1 : MAX_LINES);
    return tile(
      false,
      11,
      <>
        {text(day.when, 11, "regular", colors.muted)}
        {titleRow(day.title, day.symbol, 18, colors.text)}
        {shown.map(({ name }, i) => (
          <HStack key={i} modifiers={[padding({ top: 2 })]}>
            {text(name, 12)}
          </HStack>
        ))}
        {isCut ? text(more(day.exercises.length - shown.length), 12) : null}
        <Spacer minLength={0} />
      </>,
    );
  };

  const side = (children: React.ReactNode) => (
    <VStack spacing={8} modifiers={[frame({ width: SIDE_WIDTH })]}>
      {children}
    </VStack>
  );

  const moon = (
    <VStack
      spacing={0}
      modifiers={[aspectRatio({ ratio: 1, contentMode: "fit" })]}
    >
      {MOON.map((line, y) => (
        <HStack key={y} spacing={0}>
          {line.split("").map((mark, x) => {
            const scale = STARS[mark] ?? (Number(mark) || 0) / 10;
            return (
              <RoundedRectangle
                key={x}
                cornerRadius={4}
                modifiers={[
                  foregroundStyle(
                    isTinted || scale === 0
                      ? colors.text
                      : {
                          type: "linearGradient",
                          colors: colors.trainedGlass.fill,
                          startPoint: { x: 0.5, y: 0 },
                          endPoint: { x: 0.5, y: 0.6 },
                        },
                  ),
                  scaleEffect(scale || 0.1),
                  opacity(scale === 0 ? 0 : STARS[mark] ? 0.75 : 1),
                ]}
              />
            );
          })}
        </HStack>
      ))}
    </VStack>
  );

  const header = (left: string, right: string) => (
    <HStack spacing={8}>
      {text(left, 13, "semibold")}
      <Spacer minLength={0} />
      {text(right, 13, "regular", colors.muted)}
    </HStack>
  );

  const body = () => {
    if (content.kind === "message") {
      return tile(
        true,
        18,
        <>
          {text(content.title, 30, "bold", ink)}
          <Spacer minLength={0} />
          {text(content.text, 16, "medium", ink, 3)}
          <ZStack
            modifiers={[frame({ width: 164, height: 38 }), padding({ top: 14 })]}
          >
            <RoundedRectangle
              cornerRadius={19}
              modifiers={[foregroundStyle(ink), opacity(isTinted ? 0.3 : 1)]}
            />
            {text(
              content.button,
              14,
              "semibold",
              isTinted ? colors.text : colors.onInk,
            )}
          </ZStack>
        </>,
      );
    }

    if (content.kind === "recent") {
      const { latest, earlier } = content;
      return (
        <>
          {header("This week", content.summary)}
          <HStack spacing={6}>
            {content.week.map(({ letter, state, symbol }, i) => (
              <VStack key={i} spacing={3}>
                {text(letter, 11, "semibold", colors.muted)}
                <ZStack
                  modifiers={[
                    aspectRatio({ ratio: 1, contentMode: "fit" }),
                    // Days to come are a faint version of one without training.
                    opacity(state === "coming" ? 0.4 : 1),
                  ]}
                >
                  {glass(
                    state === "trained",
                    11,
                    state === "trained" ? 0.6 : 0.15,
                  )}
                  {symbol ? text(symbol, 18) : null}
                </ZStack>
              </VStack>
            ))}
          </HStack>
          <HStack spacing={8}>
            {tile(
              false,
              13,
              <>
                {text(latest.when, 11, "regular", colors.muted)}
                {titleRow(latest.title, latest.symbol, 22, colors.text)}
                {latest.exercises
                  .slice(0, latest.exercises.length > 5 ? 4 : 5)
                  .map(({ name, sets }, i) => (
                    <VStack key={i} spacing={0}>
                      <Spacer minLength={2} />
                      <HStack spacing={6}>
                        {text(name, 13, "semibold")}
                        <Spacer minLength={0} />
                        {text(sets, 13, "regular", colors.muted)}
                      </HStack>
                    </VStack>
                  ))}
                {latest.exercises.length > 5
                  ? text(more(latest.exercises.length - 4), 13)
                  : null}
                {latest.exercises.length < 4 ? <Spacer minLength={0} /> : null}
              </>,
            )}
            {earlier.length > 0 ? side(sideTile(earlier[0])) : null}
          </HStack>
        </>
      );
    }

    const { today: workoutToday, last } = content;
    return (
      <>
        {header(content.program, content.position)}
        <HStack spacing={8}>
          {workoutToday
            ? tile(
                true,
                14,
                workout(
                  workoutToday.title,
                  workoutToday.symbol,
                  workoutToday.exercises,
                  ink,
                  ink,
                ),
              )
            : tile(
                false,
                13,
                <>
                  {text("Today", 11, "regular", colors.muted)}
                  <Spacer minLength={4} />
                  <HStack spacing={0}>
                    <Spacer minLength={0} />
                    {moon}
                    <Spacer minLength={0} />
                  </HStack>
                  <Spacer minLength={4} />
                  {text("Rest", 30, "bold")}
                  {last ? (
                    <RoundedRectangle
                      modifiers={[
                        foregroundStyle(colors.hairline),
                        frame({ height: 1 }),
                        padding({ vertical: 8 }),
                      ]}
                    />
                  ) : null}
                  {last
                    ? text(last.when, 11, "regular", colors.muted)
                    : null}
                  {last
                    ? titleRow(last.title, last.symbol, 18, colors.text)
                    : null}
                </>,
              )}
          {side(
            content.next.map((day, i) => (
              <ZStack key={i}>{sideTile(day)}</ZStack>
            )),
          )}
        </HStack>
      </>
    );
  };

  return (
    <VStack
      spacing={10}
      modifiers={[
        padding({ all: 16 }),
        containerBackground(
          {
            type: "linearGradient",
            colors: colors.panel,
            startPoint: { x: 0.5, y: 0 },
            endPoint: { x: 0.5, y: 1 },
          },
          "widget",
        ),
        widgetURL("fitnesschronicle://"),
      ]}
    >
      {body()}
    </VStack>
  );
};

export default createWidget(
  PROGRAM_WIDGET_NAME,
  ProgramWidget,
  EMPTY_PROGRAM_WIDGET,
);
