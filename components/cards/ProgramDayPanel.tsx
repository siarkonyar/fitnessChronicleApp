import ProgramDayTile from "@/components/cards/ProgramDayTile";
import ExerciseSetRow from "@/components/exercise/ExerciseSetRow";
import { Feather } from "@/components/ui/Icons";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SLIDE_TIMING, SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useOpenView, type OpenViewHandler } from "@/hooks/useOpenView";
import { numberNormalSets } from "@/lib/setTypes";
import { toTitleCase } from "@/lib/utils";
import type { ProgramDaySchema } from "@/types/types";
import React, { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import type { z } from "zod";

type ProgramDay = z.infer<typeof ProgramDaySchema>;
type ProgramExercise = NonNullable<ProgramDay["exercises"]>[number];

const HEAD_CLASS_NAME =
  "min-h-[68px] flex-row items-center gap-[14px] py-[7px] pl-[8px] pr-[16px]";
const HALF_TURN = 180;

function dayName({ isRestDay, label }: ProgramDay): string {
  if (isRestDay) return "Rest day";
  return label?.description ?? label?.label ?? "Workout day";
}

/** Points down, and turns to point up while the day slides open. */
function Chevron({ isOpen }: { isOpen: boolean }) {
  const theme = useColorScheme() ?? "light";
  const angle = useSharedValue(isOpen ? HALF_TURN : 0);

  useEffect(() => {
    angle.set(withTiming(isOpen ? HALF_TURN : 0, SLIDE_TIMING));
  }, [isOpen, angle]);

  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.get()}deg` }],
  }));

  return (
    <Animated.View style={turn}>
      <Feather name="chevron-down" size={20} color={Colors[theme].mutedText} />
    </Animated.View>
  );
}

function Exercise({ exercise }: { exercise: ProgramExercise }) {
  const theme = useColorScheme() ?? "light";
  const numbers = numberNormalSets(exercise.sets);

  return (
    <View className="pt-[6px]">
      <View className="min-h-[44px] justify-center">
        <SkeletonText
          className="text-xl leading-[26px] font-bold tracking-[-0.4px]"
          style={{ color: Colors[theme].text }}
        >
          {toTitleCase(exercise.activity)}
        </SkeletonText>
      </View>
      {exercise.sets.map((set, index) => (
        <ExerciseSetRow
          key={index}
          set={set}
          number={numbers[index]}
          repsOnly
        />
      ))}
    </View>
  );
}

function Exercises({ exercises }: { exercises: ProgramExercise[] }) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="px-[18px] pb-[10px]">
      {exercises.map((exercise, index) => (
        <Exercise key={index} exercise={exercise} />
      ))}
      {exercises.length === 0 && (
        <SkeletonText
          className="py-[6px] text-base"
          style={{ color: Colors[theme].mutedText }}
        >
          No exercises yet
        </SkeletonText>
      )}
    </View>
  );
}

export interface ProgramDayPanelProps {
  /** Counts from 1. */
  number: number;
  day: ProgramDay;
  isCurrent: boolean;
  isOpen: boolean;
  onToggle: () => void;
  /** Gets the whole day once it is open, to keep it in view. */
  onOpen: OpenViewHandler;
}

/** One day of a program. Unless it is a rest day, a tap shows its exercises. */
export default function ProgramDayPanel({
  number,
  day,
  isCurrent,
  isOpen,
  onToggle,
  onOpen,
}: ProgramDayPanelProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const view = useOpenView(isOpen, onOpen);
  const name = dayName(day);
  const label = `Day ${number}, ${name}`;

  const face = (
    <>
      <View className="w-[42px]">
        <ProgramDayTile number={number} day={day} isCurrent={isCurrent} />
      </View>
      <SkeletonText
        className="flex-1 text-2xl leading-[28px] font-semibold tracking-[-0.72px]"
        style={{ color: palette.text }}
      >
        {name}
      </SkeletonText>
    </>
  );

  return (
    <View
      ref={view}
      className="mb-[8px] border-[2px] rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: palette.cardBackground,
        borderColor: isOpen ? palette.highlight : palette.transparent,
      }}
    >
      {day.isRestDay ? (
        <View accessible accessibilityLabel={label} className={HEAD_CLASS_NAME}>
          {face}
        </View>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ expanded: isOpen }}
            onPress={onToggle}
            className={HEAD_CLASS_NAME}
          >
            {face}
            <Chevron isOpen={isOpen} />
          </Pressable>
          <SlideOpen open={isOpen}>
            <Exercises exercises={day.exercises ?? []} />
          </SlideOpen>
        </>
      )}
    </View>
  );
}
