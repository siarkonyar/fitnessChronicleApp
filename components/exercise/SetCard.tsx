import SetFields, { type SetFieldsProps } from "@/components/exercise/SetFields";
import SetMark from "@/components/exercise/SetMark";
import { IconButton } from "@/components/ui/IconButton";
import { Feather } from "@/components/ui/Icons";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { FormSet } from "@/hooks/useExerciseSets";
import { getSetType } from "@/lib/setTypes";
import {
  formatReps,
  measureHasReps,
  SET_UNITS,
  type Measure,
} from "@/lib/setValues";
import React from "react";
import { Pressable, View } from "react-native";

function Figure({
  figure,
  unit,
  className,
}: {
  figure: string;
  unit: string;
  className: string;
}) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className={`flex-row items-baseline gap-[5px] ${className}`}>
      <SkeletonText
        className="text-2xl font-semibold tracking-[-0.72px] tabular-nums"
        style={{ color: Colors[theme].text }}
      >
        {figure}
      </SkeletonText>
      <SkeletonText
        className="text-sm leading-[20px]"
        style={{ color: Colors[theme].mutedText }}
      >
        {unit}
      </SkeletonText>
    </View>
  );
}

interface ClosedHeadProps {
  set: FormSet;
  number: number;
  measure: Measure;
  repsOnly: boolean;
  onPress: () => void;
}

function ClosedHead({
  set,
  number,
  measure,
  repsOnly,
  onPress,
}: ClosedHeadProps) {
  const isSkeleton = useIsSkeleton();
  const reps = formatReps(set.reps);

  return (
    <Pressable
      testID="set-row-closed"
      accessibilityRole="button"
      disabled={isSkeleton}
      onPress={onPress}
      className="h-[60px] px-[12px] flex-row items-center"
    >
      <View className="w-[52px] items-start">
        <SetMark setType={set.setType} number={number} size="large" />
      </View>
      {repsOnly ? (
        <Figure figure={reps} unit="reps" className="flex-1" />
      ) : (
        <Figure
          figure={set.value}
          unit={SET_UNITS[measure]}
          className="flex-1"
        />
      )}
      {!repsOnly && measureHasReps(measure) && (
        <Figure figure={reps} unit="reps" className="w-[124px]" />
      )}
    </Pressable>
  );
}

interface OpenHeadProps {
  set: FormSet;
  number: number;
  onChooseType: () => void;
  onCopy: () => void;
  onRemove: () => void;
}

function OpenHead({
  set,
  number,
  onChooseType,
  onCopy,
  onRemove,
}: OpenHeadProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const { name } = getSetType(set.setType);

  return (
    <View className="h-[60px] px-[8px] flex-row items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Set type: ${name}`}
        onPress={onChooseType}
        className="h-[44px] px-[8px] mr-auto flex-row items-center gap-[8px] active:opacity-70"
      >
        <SetMark setType={set.setType} number={number} size="large" />
        <SkeletonText
          className="text-base font-semibold"
          style={{ color: palette.text }}
        >
          {name}
        </SkeletonText>
        <Feather name="chevron-down" size={16} color={palette.mutedText} />
      </Pressable>
      <IconButton
        icon="copy"
        size={20}
        accessibilityLabel="Copy set"
        color={palette.text}
        onPress={onCopy}
      />
      <IconButton
        icon="delete"
        size={20}
        accessibilityLabel="Remove set"
        color={palette.text}
        onPress={onRemove}
      />
    </View>
  );
}

export interface SetCardProps
  extends SetFieldsProps, Omit<OpenHeadProps, "set"> {
  isOpen: boolean;
  onOpen: () => void;
}

/**
 * One set of an exercise form. Closed it is a row with the set's figures; open
 * the same card gets an outline, its actions, and the fields under them.
 */
export default function SetCard({
  set,
  number,
  measure,
  repType,
  repsOnly,
  isOpen,
  onOpen,
  onChange,
  ...actions
}: SetCardProps) {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();
  const palette = Colors[theme];
  const { color } = getSetType(set.setType);
  const hasTint = color !== null && !isOpen && !isSkeleton;

  return (
    <View
      testID="set-card"
      className={`mb-[8px] border-[2px] ${isOpen ? "rounded-[24px]" : "rounded-[22px]"}`}
      style={{
        backgroundColor: hasTint
          ? `${palette[color]}24`
          : palette.cardBackground,
        borderColor: isOpen ? palette.highlight : palette.transparent,
      }}
    >
      {isOpen ? (
        <OpenHead set={set} number={number} {...actions} />
      ) : (
        <ClosedHead
          set={set}
          number={number}
          measure={measure}
          repsOnly={repsOnly}
          onPress={onOpen}
        />
      )}
      <SlideOpen open={isOpen}>
        <SetFields
          set={set}
          measure={measure}
          repType={repType}
          repsOnly={repsOnly}
          onChange={onChange}
        />
      </SlideOpen>
    </View>
  );
}
