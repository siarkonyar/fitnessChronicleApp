import { ThemedText } from "@/components/ThemedText";
import { Feather } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { View } from "react-native";

export interface EmptyListProps {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
  /** What to do about it. */
  hint: string;
}

/** What a card says in place of a list that has nothing in it yet. */
export function EmptyList({ icon, title, hint }: EmptyListProps) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="items-center py-8">
      <Feather name={icon} size={32} color={Colors[theme].mutedText} />
      <ThemedText
        className="text-center text-base font-semibold mt-4"
        lightColor={Colors.light.mutedText}
        darkColor={Colors.dark.mutedText}
      >
        {title}
      </ThemedText>
      <ThemedText
        className="text-center mt-1"
        lightColor={Colors.light.mutedText}
        darkColor={Colors.dark.mutedText}
      >
        {hint}
      </ThemedText>
    </View>
  );
}
