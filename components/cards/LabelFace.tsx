import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { LabelSchema } from "@/types/types";
import React from "react";
import type { z } from "zod";

interface LabelFaceProps {
  label: Pick<z.infer<typeof LabelSchema>, "label" | "description">;
}

/**
 * A label's symbol and name, side by side in a row with 10 pixels in front.
 * The symbol's box is a little wider than a 26 pixel emoji and has a fixed
 * size, so it does not follow the system font size.
 */
export function LabelFace({ label }: LabelFaceProps) {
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
      <SkeletonText
        className="flex-1 text-2xl leading-[28px] font-semibold tracking-[-0.72px]"
        style={{ color: Colors[theme].text }}
      >
        {label.description}
      </SkeletonText>
    </>
  );
}
