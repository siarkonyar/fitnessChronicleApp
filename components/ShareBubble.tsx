import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { bubblePlacement, type BubbleRoom } from "@/lib/bubblePlacement";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

type ShareBubbleProps = {
  room: BubbleRoom;
  onPress: () => void;
};

const FADE_MS = 200;
/** Between the bubble and the button, where the tail is. */
const GAP = 12;

/**
 * A speech bubble whose tail points at the button it is rendered beside. It
 * stays invisible until its height is known, and when it fits on neither side.
 *
 * Hidden from screen readers: it reaches out of its parent, which gives it
 * wrong bounds on Android, and the button beside it does the same.
 */
export default function ShareBubble({ room, onPress }: ShareBubbleProps) {
  const theme = useColorScheme() ?? "light";
  const [height, setHeight] = useState<number | null>(null);
  const backgroundColor = Colors[theme].highlight;
  const placement =
    height === null ? null : bubblePlacement(room, height + GAP);
  const isBelow = placement === "below";

  return (
    <Animated.View
      entering={FadeIn.duration(FADE_MS)}
      exiting={FadeOut.duration(FADE_MS)}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      pointerEvents={placement ? "auto" : "none"}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`absolute right-0 w-64 ${isBelow ? "top-full" : "bottom-full"}`}
      style={isBelow ? { marginTop: GAP } : { marginBottom: GAP }}
    >
      <View className={placement ? "opacity-100" : "opacity-0"}>
        <View
          className={`absolute right-3 h-3 w-3 rotate-45 ${isBelow ? "-top-1.5" : "-bottom-1.5"}`}
          style={{ backgroundColor }}
        />
        <Pressable
          onPress={onPress}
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
            Tap to share it as a card.
          </ThemedText>
        </Pressable>
      </View>
    </Animated.View>
  );
}
