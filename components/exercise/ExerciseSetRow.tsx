import SetMark from "@/components/exercise/SetMark";
import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { formatReps, SET_UNITS } from "@/lib/setValues";
import type { SetSchema } from "@/types/types";
import React from "react";
import { View } from "react-native";
import type { z } from "zod";

type ExerciseSet = z.infer<typeof SetSchema>;

/** Shown for a value or rep count that was not filled in. */
const MISSING = "?";

interface Amount {
  figure: string;
  unit: string;
}

/**
 * What a row says: the value on the left and the reps on the right. Without a
 * value, as in program exercises, the reps take its place. Time, distance and
 * steps have no reps.
 */
function amountsOf(
  set: ExerciseSet,
  repsOnly: boolean,
): [Amount, Amount | null] {
  const hasReps = set.measure === "kg" || set.measure === "lbs";
  const reps: Amount | null = hasReps
    ? { figure: formatReps(set.reps ?? "") || MISSING, unit: "reps" }
    : null;

  if (repsOnly) return [reps ?? { figure: MISSING, unit: "reps" }, null];

  const unit = SET_UNITS[set.measure];
  if (set.value) return [{ figure: set.value, unit }, reps];
  return [reps ?? { figure: MISSING, unit }, null];
}

function AmountText({
  amount: { figure, unit },
  className = "",
}: {
  amount: Amount;
  className?: string;
}) {
  const theme = useColorScheme() ?? "light";

  return (
    <SkeletonText
      className={`text-base font-semibold tracking-[-0.16px] tabular-nums ${className}`}
      style={{ color: Colors[theme].text }}
    >
      {`${figure} `}
      <SkeletonText
        className="text-sm font-normal"
        style={{ color: Colors[theme].mutedText }}
      >
        {unit}
      </SkeletonText>
    </SkeletonText>
  );
}

export interface ExerciseSetRowProps {
  set: ExerciseSet;
  /** The number a normal set shows. */
  number: number;
  /** In a program, which has reps but neither weights nor units. */
  repsOnly?: boolean;
}

/** One set on an exercise card: mark, value and reps. */
export default function ExerciseSetRow({
  set,
  number,
  repsOnly = false,
}: ExerciseSetRowProps) {
  const [value, reps] = amountsOf(set, repsOnly);
  const line = useHairlineColor();

  return (
    <View
      testID="set-row"
      className="min-h-[41px] flex-row items-center border-t"
      style={{ borderTopColor: line }}
    >
      <View className="w-[44px] items-start">
        <SetMark setType={set.setType} number={number} />
      </View>
      <AmountText amount={value} className="flex-1" />
      {reps && <AmountText amount={reps} />}
    </View>
  );
}
