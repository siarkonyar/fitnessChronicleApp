// App.tsx
import AuthPage from "@/components/auth/AuthPage";
import { ClosePreviewButton } from "@/components/dev/ClosePreviewButton";
import { useIsDevPreview } from "@/hooks/useIsDevPreview";
import { hideSplash } from "@/lib/splashScreen";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ImageBackground, View } from "react-native";

export default function SignIn() {
  const isPreview = useIsDevPreview();

  return (
    <ImageBackground
      source={require("../assets/images/signin/signin-background.jpg")}
      style={{ flex: 1 }}
      resizeMode="cover"
      testID="signin-background"
      // Also runs when loading fails, so the splash cannot get stuck.
      onLoadEnd={hideSplash}
    >
      {/* The photo is dark in both themes, so the clock and icons stay light. */}
      <StatusBar style="light" />
      {/* Layered tints keep the background visible while improving contrast. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(7, 8, 12, 0.68)",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(255, 69, 0, 0.05)",
        }}
      />
      {/* Render the actual content inside the providers */}
      <AuthPage isPreview={isPreview} />
      {isPreview && <ClosePreviewButton />}
    </ImageBackground>
  );
}
