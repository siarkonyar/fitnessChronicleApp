import { OrangeHeaderStatusBar } from "@/components/ui/OrangeHeaderStatusBar";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Slot, useNavigation } from "expo-router";
import React from "react";

export default function DeleteAccountLayout() {
  const theme = useColorScheme() ?? "light";
  const navigation = useNavigation();

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: "Delete Account",
      headerBackTitle: "Back",
      headerTransparent: false,
      headerStyle: { backgroundColor: Colors[theme].highlight },
      headerTintColor: Colors[theme].background,
    });
  }, [theme, navigation]);

  return (
    <>
      <OrangeHeaderStatusBar />
      <Slot />
    </>
  );
}
