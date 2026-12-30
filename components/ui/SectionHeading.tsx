import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";

/** The small spaced capitals above a section of a page. */
export default function SectionHeading({ children }: { children: string }) {
  const theme = useColorScheme() ?? "light";

  return (
    <SkeletonText
      accessibilityRole="header"
      className="text-sm leading-[28px] font-semibold uppercase tracking-[2.52px]"
      style={{ color: Colors[theme].mutedText }}
    >
      {children}
    </SkeletonText>
  );
}
