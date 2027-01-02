import {
  EMPTY_PROGRAM_WIDGET,
  PROGRAM_WIDGET_NAME,
  type DatedWorkout,
  type ProgramWidgetContent,
  type ProgramWidgetProps,
} from "./programTypes";
import { Box, Column, Image, Row, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  fillMaxSize,
  openURL,
  size,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/**
 * Today's workout of the followed program on an orange tile, with the next two
 * days beside it; a moon of glass squares on a rest day. Without a program it
 * shows the latest workouts.
 *
 * Keep it the same as ProgramWidgetIos. Everything it uses must be declared
 * inside it: only its body reaches the widget. Every part has a fixed size,
 * because Android widgets cannot share out the room that is left.
 */
const ProgramWidget = (
  props: ProgramWidgetProps,
  // In dp, from plugins/android/withWidgetSize.js.
  environment: WidgetEnvironment & {
    widgetSize?: { width: number; height: number };
  },
) => {
  "widget";
  const EDGE = 14;
  const GAP = 8;
  const HEADER = 26;
  const MAX_EXERCISES = 6;

  const colors = props.colors[environment.colorScheme ?? "light"];
  const now = environment.date ?? new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const content: ProgramWidgetContent = props.days[today] ?? props.fallback;

  // Without a size it falls back to one that fits every phone.
  const { width: fullWidth, height: fullHeight } = environment.widgetSize ?? {
    width: 310,
    height: 310,
  };
  const width = fullWidth - 2 * EDGE;
  const height = fullHeight - 2 * EDGE;
  const mainWidth = Math.round((width - GAP) * 0.63);
  const sideWidth = width - GAP - mainWidth;

  const text = (
    value: string,
    fontSize: number,
    fontWeight: "400" | "500" | "700" = "400",
    color: string = colors.text,
    maxLines = 1,
  ) => (
    <Text
      color={color}
      maxLines={maxLines}
      style={{ fontSize: fontSize / props.fontScale, fontWeight }}
    >
      {value}
    </Text>
  );

  const space = (w: number, h: number) => <Box modifiers={[size(w, h)]} />;

  /** One line: what is on the left is cut off before it meets the right. */
  const line = (
    w: number,
    h: number,
    left: React.ReactNode,
    right: React.ReactNode = null,
    rightWidth = 0,
  ) => (
    <Row>
      <Box
        contentAlignment="centerStart"
        modifiers={[size(w - rightWidth, h)]}
      >
        {left}
      </Box>
      {rightWidth > 0 ? (
        <Box contentAlignment="centerEnd" modifiers={[size(rightWidth, h)]}>
          {right}
        </Box>
      ) : null}
    </Row>
  );

  const titleLine = (
    w: number,
    title: string,
    symbol: string,
    fontSize: number,
    color: string,
  ) =>
    line(
      w,
      fontSize * 1.3,
      text(title, fontSize, "700", color),
      symbol ? text(symbol, fontSize * 0.85, "400", color) : null,
      symbol ? fontSize * 1.5 : 0,
    );

  const tile = (
    w: number,
    h: number,
    edge: number,
    isOrange: boolean,
    children: React.ReactNode,
  ) => (
    <Box contentAlignment="center" modifiers={[size(w, h)]}>
      <Image
        source={{ uri: "program_widget_tile" }}
        contentScale="fillBounds"
        tint={isOrange ? colors.trained : colors.untrained}
        alpha={isOrange ? 1 : colors.untrainedStrength}
        modifiers={[size(w, h)]}
      />
      <Image
        source={{ uri: "program_widget_tile_light" }}
        contentScale="fillBounds"
        alpha={isOrange ? 1 : colors.untrainedLight}
        modifiers={[size(w, h)]}
      />
      <Box
        contentAlignment="topStart"
        modifiers={[size(w - 2 * edge, h - 2 * edge)]}
      >
        {children}
      </Box>
    </Box>
  );

  const more = (count: number) => `+ ${count} more`;
  /** How many of these to show when the last line may say how many are left. */
  const shownOf = (count: number, room: number) =>
    count <= room ? count : Math.max(0, room - 1);

  const sideTile = (day: DatedWorkout, h: number) => {
    const edge = 10;
    const lineHeight = 16;
    const w = sideWidth - 2 * edge;
    const room = Math.max(0, Math.floor((h - 2 * edge - 38) / lineHeight));
    const shown = shownOf(day.exercises.length, Math.min(room, 6));
    return tile(
      sideWidth,
      h,
      edge,
      false,
      <Column>
        {line(w, 14, text(day.when, 11, "400", colors.muted))}
        {titleLine(w, day.title, day.symbol, 18, colors.text)}
        {day.exercises.slice(0, shown).map(({ name }, i) => (
          <Box key={i}>{line(w, lineHeight, text(name, 12))}</Box>
        ))}
        {room > 0 && shown < day.exercises.length
          ? line(w, lineHeight, text(more(day.exercises.length - shown), 12))
          : null}
      </Column>,
    );
  };

  const header = (left: string, right: string) =>
    line(
      width,
      HEADER,
      text(left, 13, "700"),
      text(right, 13, "400", colors.muted),
      110,
    );

  const body = () => {
    if (content.kind === "message") {
      const edge = 18;
      const w = width - 2 * edge;
      const h = height - 2 * edge;
      return tile(
        width,
        height,
        edge,
        true,
        <Column>
          <Box contentAlignment="topStart" modifiers={[size(w, h - 120)]}>
            {text(content.title, 28, "700", colors.ink, 2)}
          </Box>
          <Box contentAlignment="centerStart" modifiers={[size(w, 74)]}>
            {text(content.text, 16, "500", colors.ink, 3)}
          </Box>
          <Box contentAlignment="center" modifiers={[size(164, 42)]}>
            <Image
              source={{ uri: "program_widget_tile" }}
              contentScale="fillBounds"
              tint={colors.ink}
              modifiers={[size(164, 38)]}
            />
            {text(content.button, 14, "700", colors.onInk)}
          </Box>
        </Column>,
      );
    }

    if (content.kind === "recent") {
      const { latest, earlier } = content;
      const slot = Math.min(44, Math.floor(width / 7));
      const side = slot - 5;
      const weekHeight = slot + 16;
      const h = height - HEADER - weekHeight - GAP;
      const edge = 12;
      const wide = earlier.length > 0 ? mainWidth : width;
      const w = wide - 2 * edge;
      const room = Math.min(6, Math.floor((h - 2 * edge - 46) / 20));
      const shown = shownOf(latest.exercises.length, room);
      const rows = Math.min(latest.exercises.length, room);
      // Shared out over the tile, but not pulled apart for a short workout.
      const rowHeight = Math.max(
        20,
        Math.min(34, Math.floor((h - 2 * edge - 46) / Math.max(1, rows))),
      );
      // Two below each other, each with room for some exercises.
      const beside = earlier.slice(0, h >= 220 ? 2 : 1);
      const besideHeight = Math.floor(
        (h - GAP * (beside.length - 1)) / Math.max(1, beside.length),
      );
      /** Days to come are a faint version of a day without training. */
      const strength = (state: string, usual: number) =>
        state === "trained" ? 1 : state === "coming" ? usual * 0.4 : usual;
      return (
        <Column>
          {header("This week", content.summary)}
          <Row>
            {content.week.map(({ letter, state, symbol }, i) => (
              <Column key={i}>
                <Box
                  contentAlignment="center"
                  modifiers={[size(Math.floor(width / 7), 16)]}
                >
                  {text(letter, 11, "700", colors.muted)}
                </Box>
                <Box
                  contentAlignment="center"
                  modifiers={[size(Math.floor(width / 7), slot)]}
                >
                  <Image
                    source={{ uri: "training_widget_square" }}
                    tint={
                      state === "trained" ? colors.trained : colors.untrained
                    }
                    alpha={strength(state, colors.untrainedStrength)}
                    modifiers={[size(side, side)]}
                  />
                  <Image
                    source={{ uri: "training_widget_square_light" }}
                    alpha={strength(state, colors.untrainedLight)}
                    modifiers={[size(side, side)]}
                  />
                  {symbol ? text(symbol, side * 0.5) : null}
                </Box>
              </Column>
            ))}
          </Row>
          {space(width, GAP)}
          <Row>
            {tile(
              wide,
              h,
              edge,
              false,
              <Column>
                {line(w, 14, text(latest.when, 11, "400", colors.muted))}
                {titleLine(w, latest.title, latest.symbol, 22, colors.text)}
                {latest.exercises.slice(0, shown).map(({ name, sets }, i) => (
                  <Box key={i}>
                    {line(
                      w,
                      rowHeight,
                      text(name, 13, "500"),
                      text(sets, 13, "400", colors.muted),
                      58,
                    )}
                  </Box>
                ))}
                {room > 0 && shown < latest.exercises.length
                  ? line(
                      w,
                      rowHeight,
                      text(more(latest.exercises.length - shown), 13),
                    )
                  : null}
              </Column>,
            )}
            {beside.length > 0 ? space(GAP, h) : null}
            <Column>
              {beside.map((day, i) => (
                <Column key={i}>
                  {i > 0 ? space(sideWidth, GAP) : null}
                  {sideTile(day, besideHeight)}
                </Column>
              ))}
            </Column>
          </Row>
        </Column>
      );
    }

    const { today: workout, last, next } = content;
    const h = height - HEADER;
    const edge = 14;
    const w = mainWidth - 2 * edge;
    const inner = h - 2 * edge;

    const workoutTile = () => {
      if (!workout) return null;
      const room = Math.min(MAX_EXERCISES, Math.floor((inner - 36) / 32));
      const shown = shownOf(workout.exercises.length, room);
      const rows = Math.min(workout.exercises.length, room);
      // Shared out over the tile, but not pulled apart for a short workout.
      const slot = Math.min(46, Math.floor((inner - 36) / Math.max(1, rows)));
      return tile(
        mainWidth,
        h,
        edge,
        true,
        <Column>
          {titleLine(w, workout.title, workout.symbol, 26, colors.ink)}
          {workout.exercises.length === 0
            ? line(w, 24, text("No exercises yet", 13, "500", colors.ink))
            : null}
          {workout.exercises.slice(0, shown).map(({ name, sets }, i) => (
            <Box
              key={i}
              contentAlignment="centerStart"
              modifiers={[size(w, slot)]}
            >
              <Column>
                {text(name, 14, "700", colors.ink)}
                {sets ? text(sets, 12, "500", colors.ink) : null}
              </Column>
            </Box>
          ))}
          {shown < workout.exercises.length
            ? line(
                w,
                slot,
                text(
                  more(workout.exercises.length - shown),
                  13,
                  "500",
                  colors.ink,
                ),
              )
            : null}
        </Column>,
      );
    };

    const restTile = () => {
      const below = last ? 98 : 40;
      // The moon lies in the middle of the room between "Today" and "Rest".
      const between = Math.max(1, inner - 14 - below);
      const moon = Math.min(w, between - 8);
      return tile(
        mainWidth,
        h,
        edge,
        false,
        <Column>
          {line(w, 14, text("Today", 11, "400", colors.muted))}
          <Box contentAlignment="center" modifiers={[size(w, between)]}>
            <Image
              source={{ uri: "program_widget_moon" }}
              tint={colors.trained}
              modifiers={[size(moon, moon)]}
            />
            <Image
              source={{ uri: "program_widget_moon_light" }}
              modifiers={[size(moon, moon)]}
            />
          </Box>
          {line(w, 40, text("Rest", 30, "700"))}
          {last ? space(w, 8) : null}
          {last ? (
            <Box modifiers={[size(w, 1), background(colors.hairline)]} />
          ) : null}
          {last ? space(w, 8) : null}
          {last
            ? line(w, 14, text(last.when, 11, "400", colors.muted))
            : null}
          {last
            ? titleLine(w, last.title, last.symbol, 18, colors.text)
            : null}
        </Column>,
      );
    };

    const sideHeight = Math.floor((h - GAP) / 2);
    return (
      <Column>
        {header(content.program, content.position)}
        <Row>
          {workout ? workoutTile() : restTile()}
          {space(GAP, h)}
          <Column>
            {sideTile(next[0], sideHeight)}
            {space(sideWidth, GAP)}
            {sideTile(next[1], sideHeight)}
          </Column>
        </Row>
      </Column>
    );
  };

  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background(colors.glass),
        openURL("fitnesschronicle://"),
      ]}
    >
      <Image
        source={{ uri: "training_widget_panel_light" }}
        contentScale="fillBounds"
        modifiers={[fillMaxSize()]}
      />
      {body()}
    </Box>
  );
};

export default createWidget(
  PROGRAM_WIDGET_NAME,
  ProgramWidget,
  EMPTY_PROGRAM_WIDGET,
);
