import SetNumberField from "@/components/exercise/SetNumberField";
import HorizontalWheelPicker from "@/components/HorizontalWheelPicker";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { useHairlineColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { repOptionsWith } from "@/constants/RepRanges";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { FormSet, RepType } from "@/hooks/useExerciseSets";
import {
  MAX_WHOLE_DIGITS,
  measureHasReps,
  SET_UNITS,
  type Measure,
} from "@/lib/setValues";
import React, { useMemo, useState } from "react";
import { View } from "react-native";

const VALUE_LABELS: Record<Measure, string> = {
  kg: "Weight",
  lbs: "Weight",
  time: "Time",
  distance: "Distance",
  steps: "Steps",
};

export interface SetFieldsProps {
  set: FormSet;
  measure: Measure;
  repType: RepType;
  repsOnly: boolean;
  onChange: (patch: Partial<Pick<FormSet, "value" | "reps">>) => void;
}

function RepRangeField({
  reps,
  hasValueAbove,
  onChange,
}: {
  reps: string;
  hasValueAbove: boolean;
  onChange: (reps: string) => void;
}) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();
  // Reps that are no range get a place of their own, and keep it once another
  // is picked, so the wheel does not move under the finger.
  const [initialReps] = useState(reps);
  const options = useMemo(
    () => repOptionsWith([initialReps, reps]),
    [initialReps, reps],
  );

  return (
    <View
      className={`px-[12px] pb-[4px] ${hasValueAbove ? "pt-[4px]" : ""}`}
    >
      <View
        className={hasValueAbove ? "border-t pt-[12px]" : ""}
        style={{ borderTopColor: line }}
      >
        <SkeletonText
          className="text-sm leading-[20px]"
          style={{ color: Colors[theme].mutedText }}
        >
          Reps
        </SkeletonText>
      </View>
      <HorizontalWheelPicker
        accessibilityLabel="Reps"
        size={hasValueAbove ? "medium" : "large"}
        items={options}
        value={reps}
        onChange={onChange}
      />
    </View>
  );
}

/** What opens under a set: its value and its reps. */
export default function SetFields({
  set,
  measure,
  repType,
  repsOnly,
  onChange,
}: SetFieldsProps) {
  const hasReps = repsOnly || measureHasReps(measure);
  const hasTypedReps = hasReps && repType === "fixed";
  const hasValue = !repsOnly;

  return (
    <View className="px-[8px] pb-[12px]">
      {(hasValue || hasTypedReps) && (
        <View className="flex-row px-[12px] pb-[4px]">
          {hasValue && (
            <SetNumberField
              label={VALUE_LABELS[measure]}
              value={set.value}
              unit={SET_UNITS[measure]}
              maxWholeDigits={MAX_WHOLE_DIGITS[measure]}
              size={hasTypedReps ? "medium" : "large"}
              onChange={(value) => onChange({ value })}
            />
          )}
          {hasTypedReps && (
            <SetNumberField
              isWhole
              label="Reps"
              value={set.reps}
              unit="reps"
              size={hasValue ? "medium" : "large"}
              onChange={(reps) => onChange({ reps })}
            />
          )}
        </View>
      )}
      {hasReps && !hasTypedReps && (
        <RepRangeField
          reps={set.reps}
          hasValueAbove={hasValue}
          onChange={(reps) => onChange({ reps })}
        />
      )}
    </View>
  );
}
