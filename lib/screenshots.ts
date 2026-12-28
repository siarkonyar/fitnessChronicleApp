import { addScreenshotListener } from "expo-screen-capture";
import { Platform } from "react-native";

/** From here on Android reports screenshots without a permission prompt. */
const ANDROID_14_API_LEVEL = 34;

const canDetectScreenshots =
  Platform.OS === "ios" ||
  (Platform.OS === "android" && Number(Platform.Version) >= ANDROID_14_API_LEVEL);

const simulatedListeners = new Set<() => void>();

/**
 * Calls `listener` after each screenshot the user takes in the app, until the
 * returned function is called. Older Android versions report nothing: there it
 * would take access to the user's photos.
 */
export function onScreenshot(listener: () => void): () => void {
  const subscription = canDetectScreenshots
    ? addScreenshotListener(listener)
    : null;
  simulatedListeners.add(listener);

  return () => {
    subscription?.remove();
    simulatedListeners.delete(listener);
  };
}

/** DEV ONLY: acts as if the user had just taken a screenshot. */
export function simulateScreenshot(): void {
  if (!__DEV__) return;
  simulatedListeners.forEach((listener) => listener());
}
