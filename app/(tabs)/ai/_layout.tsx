import { Stack } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/Colors";
import {
  KeyboardAvoidingView,
  Platform,
  View,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function AIStackLayout() {
  const theme = useColorScheme() ?? "light";
  const insets = useSafeAreaInsets();
  // On iOS a tab's bottom inset includes the tab bar, which the composer rests
  // on. On Android NativeTabs already ends the screen above the bar.
  const tabBarInset = Platform.OS === "ios" ? insets.bottom : 0;
  return (
    <KeyboardAvoidingView
      // Shows behind the keyboard's rounded corners.
      style={{ flex: 1, backgroundColor: Colors[theme].background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      // The keyboard covers the bar too, so only the rest of its height is added.
      keyboardVerticalOffset={-tabBarInset}
    >
      {/* The padding sits here because KeyboardAvoidingView sets its own. */}
      <View
        className="flex-1"
        style={{ paddingBottom: tabBarInset }}
      >
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "transparent" },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
      </View>
    </KeyboardAvoidingView>
  );
}
