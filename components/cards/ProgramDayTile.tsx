import { Feather } from "@/components/ui/Icons";
import { paperColor } from "@/components/ui/rowSurface";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { ProgramDaySchema } from "@/types/types";
import React from "react";
import { View } from "react-native";
import type { z } from "zod";

export interface ProgramDayTileProps {
  /** Counts from 1. */
  number: number;
  day: Pick<z.infer<typeof ProgramDaySchema>, "isRestDay" | "label">;
  /** The day the user is on, in the program they follow. */
  isCurrent?: boolean;
}

/** On the grey tile of the dark theme this is a lighter grey. */
export const bandColor = (theme: "light" | "dark") =>
  theme === "dark" ? `${Colors.dark.text}29` : Colors.light.text;

/**
 * A program day as a small calendar page: its number over its label's symbol,
 * or over a moon for a rest day. As wide as its parent. The height is fixed, so
 * the text does not follow the system font size.
 */
export default function ProgramDayTile({
  number,
  day,
  isCurrent = false,
}: ProgramDayTileProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { highlight } = Colors[theme];

  return (
    <View
      testID="program-day-tile"
      className="rounded-[10px] overflow-hidden"
      style={[{ backgroundColor: paperColor(theme) }, block]}
    >
      <View
        testID="program-day-tile-band"
        className="h-[17px]"
        style={[
          { backgroundColor: isCurrent ? highlight : bandColor(theme) },
          block,
        ]}
      >
        <SkeletonText
          className="text-[11px] leading-[17px] font-bold text-center"
          style={{ color: Colors.light.cardBackground }}
          maxFontSizeMultiplier={1}
          numberOfLines={1}
        >
          {number}
        </SkeletonText>
      </View>
      <View className="pt-[3px] pb-[5px]">
        {day.isRestDay ? (
          <View className="h-[28px] items-center justify-center">
            <Feather name="moon" size={19} color={highlight} />
          </View>
        ) : (
          <SkeletonText
            className="text-[21px] leading-[28px] font-bold text-center"
            style={{ color: highlight }}
            maxFontSizeMultiplier={1}
            numberOfLines={1}
          >
            {day.label?.label ?? number}
          </SkeletonText>
        )}
      </View>
    </View>
  );
}
