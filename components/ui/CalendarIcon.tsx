import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { View } from "react-native";

export interface CalendarIconProps {
  /** The short word in the band, e.g. "DEC" or "DAY". */
  top: string;
  number: string | number;
  /**
   * What the icon sits on: a white or dark card, the orange sheet head, or the
   * cream or grey row inside a card.
   */
  on?: "card" | "head" | "row";
}

function iconColors(
  theme: "light" | "dark",
  on: NonNullable<CalendarIconProps["on"]>,
) {
  const colors = Colors[theme];
  // On the orange head the icon looks the same in both themes.
  if (on === "head") {
    return {
      paper: Colors.light.cardBackground,
      band: Colors.light.text,
      ink: Colors.light.text,
    };
  }
  const cardPaper =
    theme === "dark" ? colors.inputBackground : colors.background;
  return {
    paper: on === "row" ? colors.cardBackground : cardPaper,
    band: colors.highlight,
    ink: colors.text,
  };
}

/** A torn-off calendar page: a coloured band over a large number. */
export function CalendarIcon({ top, number, on = "card" }: CalendarIconProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { paper, band, ink } = iconColors(theme, on);

  // The box has a fixed size, so its text does not follow the system font size.
  return (
    <View
      testID="calendar-icon"
      className="w-[46px] h-[50px] rounded-xl overflow-hidden"
      style={[{ backgroundColor: paper }, block]}
    >
      <View
        testID="calendar-icon-band"
        className="h-[17px]"
        style={[{ backgroundColor: band }, block]}
      >
        <SkeletonText
          className="text-[11px] leading-[17px] font-bold tracking-[0.44px] text-center"
          style={{ color: Colors.light.cardBackground }}
          maxFontSizeMultiplier={1}
          numberOfLines={1}
        >
          {top}
        </SkeletonText>
      </View>
      <SkeletonText
        className="text-2xl leading-8 font-bold tracking-[-0.96px] text-center"
        style={{ color: ink }}
        maxFontSizeMultiplier={1}
        numberOfLines={1}
      >
        {number}
      </SkeletonText>
    </View>
  );
}
