import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getSetType, type SetType } from "@/lib/setTypes";
import React from "react";
import { View } from "react-native";

export interface SetMarkProps {
  setType: SetType;
  /** The number a normal set shows; see numberNormalSets. */
  number: number;
}

/** The round mark in front of a set: its number, or the letters of its type. */
export default function SetMark({ setType, number }: SetMarkProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const palette = Colors[theme];
  const { mark, name, color } = getSetType(setType);
  const tint = color
    ? `${palette[color]}3D`
    : `${palette.text}${theme === "dark" ? "14" : "0F"}`;

  return (
    <View
      testID="set-mark"
      className="min-w-[24px] h-[24px] px-[6px] rounded-[12px] items-center justify-center"
      style={[{ backgroundColor: tint }, block]}
    >
      <SkeletonText
        className="text-xs leading-[16px] font-bold"
        style={{ color: palette.text }}
        // Letters such as "FPR" are read out as the type's name.
        accessibilityLabel={mark ? name : undefined}
      >
        {mark || number}
      </SkeletonText>
    </View>
  );
}
