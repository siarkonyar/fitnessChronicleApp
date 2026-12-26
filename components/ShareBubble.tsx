import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { BubblePlacement } from "@/lib/bubblePlacement";
import React from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

type ShareBubbleProps = {
  placement: BubblePlacement;
  onPress: () => void;
};

const FADE_MS = 200;

/** A speech bubble whose tail points at the button it is rendered beside. */
export default function ShareBubble({ placement, onPress }: ShareBubbleProps) {
  const theme = useColorScheme() ?? "light";
  const backgroundColor = Colors[theme].highlight;
  const isAbove = placement === "above";

  return (
    <Animated.View
      entering={FadeIn.duration(FADE_MS)}
      exiting={FadeOut.duration(FADE_MS)}
      className={`absolute right-0 w-60 ${isAbove ? "bottom-full mb-3" : "top-full mt-3"}`}
    >
      <View
        className={`absolute right-3 h-3 w-3 rotate-45 ${isAbove ? "-bottom-1.5" : "-top-1.5"}`}
        style={{ backgroundColor }}
      />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        className="rounded-2xl px-4 py-3 active:opacity-80"
        style={{ backgroundColor }}
      >
        <ThemedText
          className="text-base font-bold"
          lightColor={Colors.light.cardBackground}
          darkColor={Colors.light.cardBackground}
        >
          Sharing your workout?
        </ThemedText>
        <ThemedText
          className="text-sm"
          lightColor={Colors.light.cardBackground}
          darkColor={Colors.light.cardBackground}
        >
          Tap here to share it as a card.
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}
