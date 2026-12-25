import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getAuth,
  onAuthStateChanged,
} from "@react-native-firebase/auth";
import type { User } from "@/lib/firebase/authTypes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, router } from "expo-router";
import { Colors } from "../../constants/Colors";
import { getUserProfile } from "../../lib/firebase/user";
import { isProfileComplete } from "../../lib/profile";
import MyIcon from "../LogoIcon";
import AuthButtons from "./AuthButtons";

const queryClient = new QueryClient();

// The page always sits on a darkened photo, so its text stays light in both
// themes. The light theme's near-black text cannot be read there.
const palette = Colors.dark;

// Expo Router's Link ignores className, so its underline is set through style.
const LEGAL_LINK_STYLE = {
  color: palette.text,
  textDecorationLine: "underline",
} as const;

/** Space kept above and below the content, on top of the safe area. */
const SCREEN_PADDING = 16;

/** The titles are large already, so big text settings enlarge them less. */
const MAX_TITLE_SCALE = 1.4;

type AuthPageProps = {
  /** Shows the page to someone already signed in, without redirecting them. */
  isPreview?: boolean;
};

export default function AuthPage({ isPreview = false }: AuthPageProps) {
  const insets = useSafeAreaInsets();
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const handleAuthStateChanged = useCallback(
    (user: User | null) => {
      setUser(user);
      if (initializing) setInitializing(false);
    },
    [initializing],
  );

  useEffect(() => {
    let isActive = true;

    if (user && !isPreview) {
      // A newly created account has no name or gender yet, so it lands on
      // onboarding; a returning user goes straight into the app. replace()
      // rather than push(), so sign-in is not left on the back stack for the
      // onboarding screen to be dismissed back into.
      getUserProfile()
        .then((profile) => {
          if (!isActive) return;
          router.replace(
            isProfileComplete(profile) ? "/(tabs)" : "/(screens)/onboarding",
          );
        })
        .catch((error) => {
          console.warn("Could not read profile after sign-in:", error);
          if (isActive) router.replace("/(tabs)");
        });
    }

    const subscriber = onAuthStateChanged(getAuth(), handleAuthStateChanged);
    return () => {
      isActive = false;
      subscriber();
    };
  }, [user, isPreview, handleAuthStateChanged]);

  return (
    <QueryClientProvider client={queryClient}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-6"
        contentContainerStyle={{
          paddingTop: insets.top + SCREEN_PADDING,
          paddingBottom: insets.bottom + SCREEN_PADDING,
        }}
        alwaysBounceVertical={false}
      >
        <View className="w-full max-w-md grow items-center self-center pb-8 pt-10">
          <MyIcon size={72} color={palette.highlight} />

          <Text
            maxFontSizeMultiplier={MAX_TITLE_SCALE}
            className="mt-2 text-center text-sm font-bold tracking-[3px]"
            style={{ color: palette.text }}
          >
            FITNESS CHRONICLE
          </Text>

          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={MAX_TITLE_SCALE}
            className="mt-6 text-center text-4xl font-extrabold leading-[44px]"
            style={{ color: palette.text }}
          >
            Train with intent.
          </Text>

          <Text
            className="mt-3 text-center text-base leading-6"
            style={{ color: palette.text }}
          >
            Log workouts, assign labels, and keep momentum visible at a glance.
          </Text>
        </View>

        <View className="w-full max-w-md self-center">
          <AuthButtons disabled={isPreview} />

          <Text
            className="mt-6 text-center text-xs leading-5"
            style={{ color: palette.text }}
          >
            By signing in, you agree to our{"\n"}
            <Link
              href="https://siarkonyar.com/tos"
              style={LEGAL_LINK_STYLE}
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="https://siarkonyar.com/privacy"
              style={LEGAL_LINK_STYLE}
            >
              Privacy Policy
            </Link>
            .
          </Text>
          <Text
            className="mt-2 text-center text-xs leading-5"
            style={{ color: palette.mutedText }}
          >
            © 2025 Hercule. All rights reserved.
          </Text>
        </View>
      </ScrollView>
    </QueryClientProvider>
  );
}
