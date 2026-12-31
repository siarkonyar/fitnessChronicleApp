import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { IconBox } from "@/components/ui/IconBox";
import { RowDivider } from "@/components/ui/RowDivider";
import { SectionCard } from "@/components/ui/SectionCard";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { DEV_PREVIEW_PARAMS } from "@/hooks/useIsDevPreview";
import { askForAnalyticsConsent } from "@/lib/analytics/consentPrompt";
import { simulateScreenshot } from "@/lib/screenshots";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, type Href } from "expo-router";
import React from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";

type DevScreen = {
  title: string;
  description: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  open: () => void;
};

// Matches no file in app/, which is what brings up +not-found.
const MISSING_ROUTE = "/this-route-does-not-exist" as Href;

/** Home ignores screenshots until it has been open for a second. */
const HOME_SETTLE_MS = 2000;

/**
 * Every screen a user sees only once, or only in some situations. Add new ones
 * here. A screen that saves data or redirects needs a preview mode: open it
 * with DEV_PREVIEW_PARAMS and check useIsDevPreview in the screen.
 */
const DEV_SCREENS: readonly DevScreen[] = [
  {
    title: "Onboarding",
    description: "Preview. Saves nothing.",
    icon: "waving-hand",
    open: () =>
      router.push({
        pathname: "/(screens)/onboarding",
        params: DEV_PREVIEW_PARAMS,
      }),
  },
  {
    title: "Analytics Consent Prompt",
    description: "Shows the alert and ignores the answer.",
    icon: "insights",
    open: () => {
      void askForAnalyticsConsent();
    },
  },
  {
    title: "Sign In",
    description: "Preview. You stay signed in.",
    icon: "login",
    open: () =>
      router.push({ pathname: "/signin", params: DEV_PREVIEW_PARAMS }),
  },
  {
    title: "Splash",
    description: "Replays, then opens the app as usual.",
    icon: "bolt",
    open: () => router.replace("/"),
  },
  {
    title: "Screenshot Share Bubble",
    description: "Opens Home. Needs a log today and its share button in view.",
    icon: "chat-bubble-outline",
    open: () => {
      router.dismissTo("/(tabs)");
      setTimeout(simulateScreenshot, HOME_SETTLE_MS);
    },
  },
  {
    title: "Coach Animations",
    description: "Plays a demo with every tool. No AI, saves nothing.",
    icon: "auto-awesome",
    open: () => router.push("/(screens)/devTools/coach"),
  },
  {
    title: "Not Found",
    description: "The screen for a route that does not exist.",
    icon: "help-outline",
    open: () => router.push(MISSING_ROUTE),
  },
];

export default function DevTools() {
  const theme = useColorScheme() ?? "light";

  return (
    <ThemedView className="flex-1">
      <ScrollView className="px-4" contentContainerClassName="pb-12 pt-2">
        <ThemedText type="label" className="mb-3 ml-2 mt-4">
          Screens
        </ThemedText>

        <SectionCard>
          {DEV_SCREENS.map((screen, index) => (
            <React.Fragment key={screen.title}>
              {index > 0 && <RowDivider />}
              <TouchableOpacity
                className="flex-row items-center px-4 py-4"
                onPress={screen.open}
                activeOpacity={0.7}
              >
                <IconBox name={screen.icon} color={Colors[theme].highlight} />
                <View className="ml-3 flex-1">
                  <ThemedText className="text-base">{screen.title}</ThemedText>
                  <ThemedText
                    lightColor={Colors.light.mutedText}
                    darkColor={Colors.dark.mutedText}
                  >
                    {screen.description}
                  </ThemedText>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={22}
                  color={Colors[theme].mutedText}
                />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </SectionCard>
      </ScrollView>
    </ThemedView>
  );
}
