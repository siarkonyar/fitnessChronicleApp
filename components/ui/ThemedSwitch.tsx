import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { Switch, View } from "react-native";

interface ThemedSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
}

/** The app's on/off switch. Keeps its size as a block while loading. */
export function ThemedSwitch({ value, onValueChange }: ThemedSwitchProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();

  return (
    <View className="rounded-full" style={block}>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: Colors[theme].inputBackground,
          true: Colors[theme].highlight,
        }}
        thumbColor={Colors[theme].background}
        ios_backgroundColor={Colors[theme].inputBackground}
        style={block ? { opacity: 0 } : undefined}
      />
    </View>
  );
}
