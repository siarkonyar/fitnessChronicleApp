import { ThemedText } from "@/components/ThemedText";
import { Feather, MaterialIcons, type FeatherIconName } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { View } from "react-native";

export default function EmptyState({
  icon,
  title,
  description,
}: {
  icon: FeatherIconName | "fitness-center";
  title: string;
  description: string;
}) {
  const theme = useColorScheme() ?? "light";

  const iconProps = { size: 32, color: Colors[theme].mutedText };

  return (
    <View className="items-center py-8">
      {icon === "fitness-center" ? (
        <MaterialIcons name={icon} {...iconProps} />
      ) : (
        <Feather name={icon} {...iconProps} />
      )}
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
        {description}
      </ThemedText>
    </View>
  );
}
