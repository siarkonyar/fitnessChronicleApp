import { NativeTabs } from "expo-router/native-tabs";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform } from "react-native";

import { Colors } from "@/constants/Colors";
import { ActiveProgramProvider } from "@/context/ActiveProgramContext";
import { ChatProvider } from "@/context/ChatContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getHapticsEnabled } from "@/lib/offlineStorage";

/** Hex alpha suffix: the ripple is a wash of the highlight. */
const RIPPLE_ALPHA = "29";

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

  return {
    backgroundColor: colors.tabBackGround,
    iconColor: {
      default: colors.tabIconDefault,
      // On the solid pill, like the text of the primary buttons and headers.
      selected: colors.cardBackground,
    },
    labelStyle: {
      default: { color: colors.tabIconDefault },
      // Text this small needs more contrast than the orange has.
      selected: { color: colors.text },
    },
    indicatorColor: colors.highlight,
    rippleColor: `${colors.highlight}${RIPPLE_ALPHA}`,
    labelVisibilityMode: "labeled",
  } as const;
}

export default function TabLayout() {
  const theme = useColorScheme() ?? "light";
  const pageProps = {
    // The pages set their own insets on iOS, see useGlassHeader. These would
    // add the status bar a second time.
    disableAutomaticContentInsets: Platform.OS === "ios",
    // The pages do this with useScrollToTop, on both platforms. The system
    // finds only some of their scroll views.
    disableScrollToTop: true,
  };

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
          <NativeTabs.Trigger name="index" {...pageProps}>
            <NativeTabs.Trigger.Icon
              src={require("@/assets/images/tab-home.png")}
              renderingMode="template"
            />
            <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="ai" {...pageProps}>
            <NativeTabs.Trigger.Icon sf="sparkles" md="auto_awesome" />
            <NativeTabs.Trigger.Label>Coach</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="calendar" {...pageProps}>
            <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
            <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="profile" {...pageProps}>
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
