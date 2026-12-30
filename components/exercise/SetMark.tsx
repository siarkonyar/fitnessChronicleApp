import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { faintFillColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getSetType, type SetType } from "@/lib/setTypes";
import React from "react";
import { View } from "react-native";

export interface SetMarkProps {
  setType: SetType;
  /** The number a normal set shows; see numberNormalSets. */
  number: number;
  /** "small" on exercise cards, "large" in the set editor. */
  size?: keyof typeof SIZES;
}

const SIZES = {
  small: {
    circle: "min-w-[24px] h-[24px] px-[6px] rounded-[12px]",
    text: "text-xs leading-[16px]",
  },
  large: {
    circle: "min-w-[32px] h-[32px] px-[7px] rounded-[16px]",
    text: "text-sm leading-[20px]",
  },
};

/** The round mark in front of a set: its number, or the letters of its type. */
export default function SetMark({
  setType,
  number,
  size = "small",
}: SetMarkProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const palette = Colors[theme];
  const { mark, name, color } = getSetType(setType);
  const tint = color
    ? `${palette[color]}3D`
    : faintFillColor(theme);

  return (
    <View
      testID="set-mark"
      className={`${SIZES[size].circle} items-center justify-center`}
      style={[{ backgroundColor: tint }, block]}
    >
      <SkeletonText
        className={`${SIZES[size].text} font-bold`}
        style={{ color: palette.text }}
        // Letters such as "FPR" are read out as the type's name.
        accessibilityLabel={mark ? name : undefined}
      >
        {mark || number}
      </SkeletonText>
    </View>
  );
}
