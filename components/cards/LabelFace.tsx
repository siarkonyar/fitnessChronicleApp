import { Feather } from "@/components/ui/Icons";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { LabelSchema } from "@/types/types";
import React from "react";
import { View } from "react-native";
import type { z } from "zod";

interface LabelFaceProps {
  label: Pick<z.infer<typeof LabelSchema>, "label" | "description">;
  /** The row is as wide as its content, instead of the name filling it. */
  fitsContent?: boolean;
}

interface NameProps {
  fitsContent: boolean;
  children: string;
}

function Name({ fitsContent, children }: NameProps) {
  const theme = useColorScheme() ?? "light";

  return (
    <SkeletonText
      // A name that grows, even from its own width, stretches the row on a
      // device to all the room there is.
      className={`${fitsContent ? "shrink" : "flex-1"} text-2xl leading-[28px] font-semibold tracking-[-0.72px]`}
      style={{ color: Colors[theme].text }}
    >
      {children}
    </SkeletonText>
  );
}

/**
 * A label's symbol and name, side by side in a row with 10 pixels in front.
 * The symbol's box is a little wider than a 26 pixel emoji and has a fixed
 * size, so it does not follow the system font size.
 */
export function LabelFace({ label, fitsContent = false }: LabelFaceProps) {
  const theme = useColorScheme() ?? "light";

  return (
    <>
      <SkeletonText
        className="w-[40px] mr-[12px] text-[26px] leading-[32px] font-bold text-center"
        style={{ color: Colors[theme].highlight }}
        maxFontSizeMultiplier={1}
        numberOfLines={1}
      >
        {label.label}
      </SkeletonText>
      <Name fitsContent={fitsContent}>{label.description}</Name>
    </>
  );
}

/** Stands where a label would, for the rest day of a program. Fits its row. */
export function RestDayFace() {
  const theme = useColorScheme() ?? "light";

  return (
    <>
      <View className="w-[40px] mr-[12px] items-center">
        <Feather name="moon" size={24} color={Colors[theme].highlight} />
      </View>
      <Name fitsContent>Rest day</Name>
    </>
  );
}
