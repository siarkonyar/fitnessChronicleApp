import { IconButton } from "@/components/ui/IconButton";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The way out of a previewed screen that has no back button of its own. */
export function ClosePreviewButton() {
  const insets = useSafeAreaInsets();

  return (
    <View className="absolute right-4 z-10" style={{ top: insets.top + 8 }}>
      <IconButton
        icon="cancel"
        accessibilityLabel="Close preview"
        onPress={() => router.back()}
      />
    </View>
  );
}
