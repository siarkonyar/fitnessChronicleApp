import { OrangeHeaderStatusBar } from "@/components/ui/OrangeHeaderStatusBar";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Redirect, Slot, useNavigation } from "expo-router";
import React from "react";

export default function DevToolsLayout() {
  const theme = useColorScheme() ?? "light";
  const navigation = useNavigation();

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: "Developer Tools",
      headerBackTitle: "Back",
      headerTransparent: false,
      headerStyle: { backgroundColor: Colors[theme].highlight },
      headerTintColor: Colors[theme].background,
    });
  }, [theme, navigation]);

  // Expo Router registers every file as a route, so hiding the Settings row is
  // not enough: a deep link could still open this screen in a release build.
  if (!__DEV__) return <Redirect href="/(tabs)" />;

  return (
    <>
      <OrangeHeaderStatusBar />
      <Slot />
    </>
  );
}
