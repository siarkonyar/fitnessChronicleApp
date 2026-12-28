import { Stack } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import MyIcon from "@/components/LogoIcon";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import BetaBadge from "@/components/ui/BetaBadge";
import { useChatContext } from "@/context/ChatContext";
import { Feather } from "@expo/vector-icons";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  View,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function AIStackLayout() {
  const theme = useColorScheme() ?? "light";
  const insets = useSafeAreaInsets();
  // On iOS a tab's bottom inset includes the tab bar, which the composer rests
  // on. On Android NativeTabs already ends the screen above the bar.
  const tabBarInset = Platform.OS === "ios" ? insets.bottom : 0;
  const { clearChat, isSending } = useChatContext();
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
        {/* Fixed left header */}
        {/* <BlurView intensity={50} tint={"dark"}>
          <View className="px-4 py-3">
            <ThemedText type="title">Calendar</ThemedText>
          </View>
        </BlurView> */}

        <View
          className="px-4 py-3 justify-between items-center flex-row"
          style={{
            paddingTop: insets.top,
            backgroundColor: Colors[theme].highlight,
          }}
        >
          <View className="flex-row items-center">
            <MyIcon size={32} color={Colors[theme].cardBackground} />
            <ThemedText
              lightColor={Colors[theme].cardBackground}
              darkColor={Colors[theme].cardBackground}
              type="title"
              className="ml-1"
            >
              ercule AI
            </ThemedText>
            <BetaBadge className="ml-2" />
          </View>
          <Pressable
            onPress={clearChat}
            // A reply in progress would land in the chat that was just cleared.
            disabled={isSending}
            className={`p-2 active:opacity-70 ${isSending ? "opacity-40" : ""}`}
            accessibilityRole="button"
            accessibilityLabel="Clear chat"
            accessibilityState={{ disabled: isSending }}
          >
            <Feather
              name="refresh-cw"
              size={20}
              color={Colors[theme].cardBackground}
            />
          </Pressable>
        </View>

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
