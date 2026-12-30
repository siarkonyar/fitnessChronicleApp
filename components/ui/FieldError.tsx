import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { View } from "react-native";

/** What is wrong with the field above it. Read out as soon as it appears. */
export function FieldError({ message }: { message: string }) {
  const theme = useColorScheme() ?? "light";

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="mt-[8px] flex-row items-center gap-[8px]"
    >
      <View
        className="w-[8px] h-[8px] rounded-[4px]"
        style={{ backgroundColor: Colors[theme].danger }}
      />
      <SkeletonText
        className="shrink text-sm leading-[20px] font-medium"
        style={{ color: Colors[theme].text }}
      >
        {message}
      </SkeletonText>
    </View>
  );
}
