import { hideSplash } from "@/lib/splashScreen";
import { useSegments } from "expo-router";
import { useEffect } from "react";

/**
 * Hides the native splash once the first real screen is drawn.
 *
 * Reads segments, not the pathname: the start screen and Home are both "/".
 * Sign-in hides the splash itself, when its background image is ready.
 */
export function useSplashHandoff(): void {
  const screen: string | undefined = useSegments()[0];

  useEffect(() => {
    if (!screen || screen === "signin") return;

    // The first frame draws the screen; by the second it is visible.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(hideSplash);
    });
    return () => cancelAnimationFrame(frame);
  }, [screen]);
}
