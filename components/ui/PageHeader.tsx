import { Feather } from "@/components/ui/Icons";
import { SkeletonMode } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { router } from "expo-router";
import React from "react";
import { Pressable, View } from "react-native";

export interface PageHeaderProps {
  title: string;
  /** One 44 point control at the right, such as an IconButton. */
  right?: React.ReactNode;
  /**
   * Draws the header as a skeleton. The back button still works, as long as
   * the header is outside the page's SkeletonScope, which takes no touches.
   */
  isLoading?: boolean;
}

/** A page opened by a link has nothing below it, and goes to Home instead. */
function goBack() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace("/(tabs)");
}

/** The header a page draws itself, in place of the native one. */
export default function PageHeader({
  title,
  right,
  isLoading = false,
}: PageHeaderProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];

  return (
    <View className="flex-row items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={goBack}
        className="w-[44px] h-[44px] items-start justify-center active:opacity-70"
      >
        <SkeletonMode loading={isLoading}>
          <Feather name="chevron-left" size={26} color={palette.text} />
        </SkeletonMode>
      </Pressable>
      <SkeletonMode loading={isLoading}>
        <View className="flex-1 items-center">
          <SkeletonText
            accessibilityRole="header"
            numberOfLines={1}
            className="text-base font-semibold"
            style={{ color: palette.mutedText }}
          >
            {title}
          </SkeletonText>
        </View>
        <View className="w-[44px] items-end">{right}</View>
      </SkeletonMode>
    </View>
  );
}
