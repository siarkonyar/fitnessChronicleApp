import { NativeTabs } from "expo-router/native-tabs";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform } from "react-native";

import { Colors } from "@/constants/Colors";
import { ActiveProgramProvider } from "@/context/ActiveProgramContext";
import { ChatProvider } from "@/context/ChatContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getHapticsEnabled } from "@/lib/offlineStorage";

/** Hex alpha suffix: the active tab's pill and ripple are a wash of the highlight. */
const ACTIVE_TAB_ALPHA = "29";

/** Never rejects: a missing tap must not get in the way of changing tabs. */
async function playTabHaptic(): Promise<void> {
  if (Platform.OS !== "ios") return;

  try {
    if (await getHapticsEnabled()) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch (error) {
    console.error("Failed to play the tab haptic:", error);
  }
}

/** Material 3 colours. iOS gets none: its glass picks legible ones by itself. */
function androidBarProps(theme: keyof typeof Colors) {
  const colors = Colors[theme];
  const activeWash = `${colors.highlight}${ACTIVE_TAB_ALPHA}`;

  return {
    backgroundColor: colors.tabBackGround,
    iconColor: {
      default: colors.tabIconDefault,
      selected: colors.tabIconSelected,
    },
    labelStyle: {
      default: { color: colors.tabIconDefault },
      // Text this small needs more contrast than the orange has.
      selected: { color: colors.text },
    },
    indicatorColor: activeWash,
    rippleColor: activeWash,
    labelVisibilityMode: "labeled",
  } as const;
}

export default function TabLayout() {
  const theme = useColorScheme() ?? "light";

  return (
    <ChatProvider>
      <ActiveProgramProvider>
        <NativeTabs
          // Native tabs mount every tab at launch. Activity keeps the hidden
          // ones from running effects, so they do not fetch, show error alerts,
          // or announce "Loading" before they are opened.
          activityEnabled
          tintColor={Colors[theme].tabIconSelected}
          screenListeners={{ tabPress: () => void playTabHaptic() }}
          {...(Platform.OS === "android" ? androidBarProps(theme) : {})}
        >
          <NativeTabs.Trigger name="index">
            <NativeTabs.Trigger.Icon
              src={require("@/assets/images/tab-home.png")}
              renderingMode="template"
            />
            <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="ai">
            <NativeTabs.Trigger.Icon sf="sparkles" md="auto_awesome" />
            <NativeTabs.Trigger.Label>Coach</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="calendar">
            <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
            <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="profile">
            <NativeTabs.Trigger.Icon
              sf={{ default: "person", selected: "person.fill" }}
              md="person"
            />
            <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>
      </ActiveProgramProvider>
    </ChatProvider>
  );
}
