import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

/**
 * Light status bar icons for a screen under an orange header, in both themes.
 * Only while the screen is in front: it stays mounted below the next one,
 * which may be a light page.
 */
export function OrangeHeaderStatusBar() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}
