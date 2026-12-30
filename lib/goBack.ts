import { router } from "expo-router";

/** A page opened by a link has nothing below it, and goes to Home instead. */
export function goBack(): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace("/(tabs)");
}
