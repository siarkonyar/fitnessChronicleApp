import * as SplashScreen from "expo-splash-screen";

/** Longest the native splash may cover the app if no screen reports itself. */
export const MAX_SPLASH_MS = 8000;

/** Keeps the native splash up. Call before the first render. */
export function holdSplash(): void {
  SplashScreen.preventAutoHideAsync().catch((error) => {
    console.warn("Could not hold the splash screen:", error);
  });
  setTimeout(hideSplash, MAX_SPLASH_MS);
}

/** Safe to call again after the splash has gone. */
export function hideSplash(): void {
  SplashScreen.hide();
}
