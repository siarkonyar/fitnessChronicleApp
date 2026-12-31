import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { View } from "react-native";

/** What the user wrote. The coach's side of the chat is CoachReply. */
export default function ChatBubble({ text }: { text: string }) {
  const theme = useColorScheme() ?? "light";
  // The bubble is the same orange in both themes, so its text is white in both.
  const white = Colors.light.cardBackground;

  return (
    <View
      className="mb-3 max-w-[85%] self-end rounded-3xl px-4 py-2"
      style={{ backgroundColor: Colors[theme].highlight }}
    >
      <ThemedText className="text-base" lightColor={white} darkColor={white}>
        {text}
      </ThemedText>
    </View>
  );
}
