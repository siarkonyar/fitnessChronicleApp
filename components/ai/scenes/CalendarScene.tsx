import { bandColor } from "@/components/cards/ProgramDayTile";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useDaySymbols, useTrainedDates } from "@/hooks/useTrainingDays";
import {
  calendarPagesOf,
  type CalendarPage,
  type DateRange,
} from "@/lib/ai/readDays";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const DAYS_PER_WEEK = 7;
/** All pages turn within this time, one shortly after the other. */
const TURN_MS = 700;
/** The part of that time a single page takes. */
const TURN_SHARE = 0.3;
const WAVE_MS = 1300;
const WAVE_PAUSE_MS = 250;
/** How long a month stays when there are several. */
const MONTH_MS = 1500;
const SYMBOLS_MS = 700;
/** Six weeks, so that the chat does not move from month to month. */
const MOST_ROWS = 6;

interface DayProps {
  date: string;
  /** Where it is on the page, from 0 at the top left to 1. */
  place: number;
  isTrained: boolean;
  symbol?: string;
  turn: SharedValue<number>;
  wave: SharedValue<number>;
  symbols: SharedValue<number>;
}

/** Turns over like a calendar page, orange when the user trained that day. */
function Day({ date, place, isTrained, symbol, turn, wave, symbols }: DayProps) {
  const theme = useColorScheme() ?? "light";
  const { highlight } = Colors[theme];
  const rest = isTrained ? 1 : 0.55;

  const pageStyle = useAnimatedStyle(() => {
    const start = place * (1 - TURN_SHARE);
    const turned = interpolate(
      turn.get(),
      [start, start + TURN_SHARE],
      [0, 1],
      "clamp",
    );
    // A band of light that crosses the page while the coach reads on.
    const light = Math.max(0, 1 - Math.abs(wave.get() - place) * 5);

    return {
      opacity: turned * Math.min(1, rest + light * 0.45),
      transform: [
        { perspective: 300 },
        { rotateX: `${(1 - turned) * -90}deg` },
        { scale: 1 + light * (isTrained ? 0.12 : 0.04) },
      ],
    };
  });
  const fillStyle = useAnimatedStyle(() => ({
    opacity: symbol ? 1 - symbols.get() : 1,
  }));
  const symbolStyle = useAnimatedStyle(() => {
    const start = place * (1 - TURN_SHARE);
    const shown = interpolate(
      symbols.get(),
      [start, start + TURN_SHARE * 0.6, start + TURN_SHARE],
      [0, 1.35, 1],
      "clamp",
    );
    return { transform: [{ scale: shown }], opacity: Math.min(1, shown) };
  });

  return (
    // NativeWind does not reach Animated.View, so its layout is a style.
    <Animated.View
      style={[
        { height: 42, borderRadius: 10, overflow: "hidden" },
        {
          backgroundColor:
            theme === "dark" ? Colors.dark.inputBackground : Colors.light.cardBackground,
        },
        pageStyle,
      ]}
    >
      <View
        className="h-[14px]"
        style={{ backgroundColor: isTrained ? highlight : bandColor(theme) }}
      >
        <Text
          className="text-[10px] leading-[14px] font-bold text-center"
          style={{ color: Colors.light.cardBackground }}
          maxFontSizeMultiplier={1}
        >
          {Number(date.slice(-2))}
        </Text>
      </View>
      <View className="flex-1 items-center justify-center">
        {isTrained && (
          <Animated.View
            style={[
              { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
              { backgroundColor: highlight },
              fillStyle,
            ]}
          />
        )}
        {symbol && (
          <Animated.View style={symbolStyle}>
            <Text
              className="text-[17px] leading-[24px] font-bold text-center"
              style={{ color: highlight }}
              maxFontSizeMultiplier={1}
              numberOfLines={1}
            >
              {symbol}
            </Text>
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

interface PageProps {
  page: CalendarPage;
  trainedDates: ReadonlySet<string>;
  daySymbols: ReadonlyMap<string, string>;
  hasSymbols: boolean;
}

function Page({ page, trainedDates, daySymbols, hasSymbols }: PageProps) {
  const turn = useSharedValue(0);
  const wave = useSharedValue(-1);
  const symbols = useSharedValue(0);

  useEffect(() => {
    turn.set(withTiming(1, { duration: TURN_MS, easing: Easing.out(Easing.quad) }));
    wave.set(-0.3);
    wave.set(
      withDelay(
        TURN_MS,
        withRepeat(
          withDelay(WAVE_PAUSE_MS, withTiming(1.3, { duration: WAVE_MS })),
          -1,
        ),
      ),
    );
  }, [turn, wave]);

  useEffect(() => {
    symbols.set(withTiming(hasSymbols ? 1 : 0, { duration: SYMBOLS_MS }));
  }, [hasSymbols, symbols]);

  const lastPlace = Math.max(1, page.days.length - 1);
  const weeks = Array.from(
    { length: page.days.length / DAYS_PER_WEEK },
    (_, week) => page.days.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );

  return (
    <View className="gap-[6px]">
      {weeks.map((week, row) => (
        <View key={row} className="flex-row gap-[6px]">
          {week.map((date, column) => (
            <View key={column} className="flex-1">
              {date && (
                <Day
                  date={date}
                  place={(row * DAYS_PER_WEEK + column) / lastPlace}
                  isTrained={trainedDates.has(date)}
                  symbol={hasSymbols ? daySymbols.get(date) : undefined}
                  turn={turn}
                  wave={wave}
                  symbols={symbols}
                />
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const monthName = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long" });

export interface CalendarSceneProps {
  range: DateRange;
  /** The coach reads the labels: each lands on its day. */
  hasSymbols?: boolean;
}

/**
 * The coach reads the user's calendar. Several months are leafed
 * through up to the latest, which then stays.
 */
export function CalendarScene({ range, hasSymbols = false }: CalendarSceneProps) {
  const isReduced = useReducedMotion();
  const trainedDates = useTrainedDates(range);
  const daySymbols = useDaySymbols(range);
  const pages = calendarPagesOf(range);
  const [turned, setTurned] = useState(0);
  const last = pages.length - 1;
  const shown = isReduced ? last : Math.min(turned, last);
  const isLeafing = shown < last;

  useEffect(() => {
    if (!isLeafing) return;
    const timer = setInterval(() => setTurned((count) => count + 1), MONTH_MS);
    return () => clearInterval(timer);
  }, [isLeafing]);

  const page = pages[shown];
  if (!page) return null;

  return (
    <View
      testID="calendar-scene"
      style={pages.length > 1 && { height: MOST_ROWS * 48 + 34 }}
    >
      {pages.length > 1 && (
        <ThemedText className="pb-[6px] text-xl leading-[24px] font-bold tracking-[-0.4px]">
          {monthName(page.key)}
        </ThemedText>
      )}
      <Page
        key={page.key}
        page={page}
        trainedDates={trainedDates}
        daySymbols={daySymbols}
        hasSymbols={hasSymbols}
      />
    </View>
  );
}
