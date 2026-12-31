import { DAYS_PER_ROW, ProgramDayTiles } from "@/components/cards/ProgramDayTiles";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { programsQuery } from "@/lib/queries/program";
import type { ProgramWithIdSchema } from "@/types/types";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import type { z } from "zod";

type Program = Pick<z.infer<typeof ProgramWithIdSchema>, "id" | "name" | "days">;

const MOST_CARDS = 3;
/** Goes through the deck of a user who has no programs yet. */
const BLANK_CARDS: readonly Program[] = ["1", "2", "3"].map((id) => ({
  id,
  name: " ",
  days: Array.from({ length: DAYS_PER_ROW }, () => ({
    isRestDay: false,
    label: { label: " ", description: "" },
  })),
}));
/** How long a card stays in front. */
const FRONT_MS = 1100;
const MOVE = { duration: 360, easing: Easing.bezier(0.25, 0.1, 0.25, 1) };
const CARD_HEIGHT = 136;
/** How much of each card behind the front one can be seen. */
const PEEK = 14;
/** How much fainter each card is than the one in front of it. */
const FADE = 0.3;
/** How far a card is pulled out of the deck before it goes to the back. */
const PULL = 70;

interface CardProps {
  program: Program;
  /** 0 is the front. */
  depth: number;
  count: number;
}

function Card({ program, depth, count }: CardProps) {
  const theme = useColorScheme() ?? "light";
  const place = useSharedValue(count);
  const pull = useSharedValue(0);

  useEffect(() => {
    const isGoingBack = depth === count - 1 && place.get() < 0.5 && count > 1;
    if (isGoingBack) {
      pull.set(
        withSequence(
          withTiming(1, { ...MOVE, duration: MOVE.duration / 2 }),
          withTiming(0, { ...MOVE, duration: MOVE.duration / 2 }),
        ),
      );
    }
    place.set(withTiming(depth, MOVE));
  }, [count, depth, place, pull]);

  const style = useAnimatedStyle(() => ({
    opacity:
      Math.min(1, count - place.get()) *
      (1 - place.get() * FADE) *
      (1 - pull.get() * 0.6),
    transform: [
      { translateY: (count - 1 - place.get()) * PEEK },
      { translateX: pull.get() * PULL },
      { rotateZ: `${pull.get() * 5}deg` },
      { scale: 1 - place.get() * 0.05 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 0,
          right: 0,
          height: CARD_HEIGHT,
          zIndex: count - depth,
          paddingHorizontal: 2,
          paddingBottom: 2,
          borderRadius: 28,
          backgroundColor: Colors[theme].highlight,
        },
        style,
      ]}
    >
      <Text
        className="px-[16px] py-[12px] text-[20px] leading-[24px] font-bold tracking-[-0.6px]"
        style={{ color: Colors.light.cardBackground }}
        maxFontSizeMultiplier={1}
        numberOfLines={1}
      >
        {program.name}
      </Text>
      <View
        className="flex-1 px-[12px] py-[14px] rounded-[26px]"
        style={{ backgroundColor: Colors[theme].cardBackground }}
      >
        <ProgramDayTiles days={program.days.slice(0, DAYS_PER_ROW)} />
      </View>
    </Animated.View>
  );
}

/** The coach goes through the user's programs, like a deck of cards. */
export function ProgramsScene() {
  const isReduced = useReducedMotion();
  const { data } = useQuery(programsQuery());
  const [moved, setMoved] = useState(0);
  const filled = (data ?? []).filter(({ days }) => days.length > 0);
  const programs = filled.length > 0 ? filled.slice(0, MOST_CARDS) : BLANK_CARDS;
  const count = programs.length;
  const isMoving = count > 1 && !isReduced;

  useEffect(() => {
    if (!isMoving) return;
    const timer = setInterval(() => setMoved((times) => times + 1), FRONT_MS);
    return () => clearInterval(timer);
  }, [isMoving]);

  return (
    <View
      testID="programs-scene"
      style={{ height: CARD_HEIGHT + (count - 1) * PEEK }}
    >
      {programs.map((program, index) => (
        <Card
          key={program.id}
          program={program}
          depth={(((index - moved) % count) + count) % count}
          count={count}
        />
      ))}
    </View>
  );
}
