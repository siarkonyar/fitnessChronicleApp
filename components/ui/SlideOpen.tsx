import React, { useEffect, useEffectEvent, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

/** How long a panel takes to open or close. */
export const SLIDE_MS = 220;

/** The animation runs on another thread and may end a few frames late. */
export const SLIDE_END_MS = SLIDE_MS + 80;

const OPEN = 1;
const CLOSED = 0;

/** The standard "ease" curve, also for what turns or fades along with it. */
export const SLIDE_TIMING = {
  duration: SLIDE_MS,
  easing: Easing.bezier(0.25, 0.1, 0.25, 1),
};

export interface SlideOpenProps {
  open: boolean;
  /** Slide in when mounted open, for something new. Off: it is just there. */
  appear?: boolean;
  /** Called when it has slid shut and its children are gone. */
  onClosed?: () => void;
  testID?: string;
  children: React.ReactNode;
}

/** Whether the children are rendered: from opening until fully closed. */
function useIsPresent(open: boolean, onClosed?: () => void): boolean {
  const [isPresent, setIsPresent] = useState(open);
  if (open && !isPresent) setIsPresent(true);

  const handleClosed = useEffectEvent(() => {
    setIsPresent(false);
    onClosed?.();
  });

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => handleClosed(), SLIDE_END_MS);
    return () => clearTimeout(timer);
  }, [open]);

  return isPresent;
}

/**
 * Opens and closes its children in place, moving everything below along.
 *
 * Children exist only while the panel is open or closing, and cannot be
 * touched or read out once it closes. With Reduce Motion on, Reanimated skips
 * the animation. Put margins and padding inside, so they slide too.
 */
export function SlideOpen({
  open,
  appear = false,
  onClosed,
  testID,
  children,
}: SlideOpenProps) {
  const isPresent = useIsPresent(open, onClosed);
  const contentHeight = useSharedValue(0);
  const progress = useSharedValue(open && !appear ? OPEN : CLOSED);

  useEffect(() => {
    progress.set(withTiming(open ? OPEN : CLOSED, SLIDE_TIMING));
  }, [open, progress]);

  // Fully open, the panel follows its content's own height, so content that
  // changes size, or has a panel of its own sliding in it, never lags or gets
  // cut off.
  const heightStyle = useAnimatedStyle(() => {
    const height: number | "auto" =
      progress.get() === OPEN ? "auto" : progress.get() * contentHeight.get();
    return { height };
  });

  return (
    <Animated.View
      testID={testID}
      // NativeWind does not reach Animated.View, so its layout is a style.
      // "scroll" also cuts off what does not fit, but lets the content have its
      // full height in a panel of height 0. With "hidden" that height is 0 too,
      // so the panel would have nothing to slide open to.
      style={[{ overflow: "scroll" }, heightStyle]}
      pointerEvents={open ? "auto" : "none"}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
    >
      {isPresent && (
        // Keeps its full height inside the shorter panel while that slides.
        <View
          className="shrink-0"
          onLayout={({ nativeEvent }) =>
            contentHeight.set(nativeEvent.layout.height)
          }
        >
          {children}
        </View>
      )}
    </Animated.View>
  );
}
