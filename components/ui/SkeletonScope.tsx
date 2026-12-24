import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";

/** One fade, out or back in. A full breath is twice this. */
const PULSE_DURATION_MS = 800;
const PULSE_MIN_OPACITY = 0.55;
/** The fade back to full opacity once loading ends. */
const SETTLE_DURATION_MS = 150;

/** Text keeps its size in a skeleton but is drawn in this colour. */
export const SKELETON_TEXT_COLOR = "transparent";

const SkeletonContext = createContext(false);

/** Whether the nearest SkeletonScope, or one around it, is loading. */
export const useIsSkeleton = (): boolean => useContext(SkeletonContext);

/**
 * The style that paints an element as a placeholder block, or null when
 * nothing is loading. Spread it last so it wins over the element's own colours;
 * it never changes a size.
 */
export function useSkeletonBlock(): (ViewStyle & TextStyle) | null {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();

  if (!isSkeleton) return null;

  const blockColor = Colors[theme].skeleton;
  return {
    backgroundColor: blockColor,
    borderColor: blockColor,
    color: SKELETON_TEXT_COLOR,
    opacity: 1,
    shadowOpacity: 0,
    elevation: 0,
  };
}

/** Null until the system has answered. */
function useReduceMotion(): boolean | null {
  const [isReduced, setIsReduced] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((isEnabled) => {
        if (isMounted) setIsReduced(isEnabled);
      })
      // No answer means the default: the pulse is gentle enough to keep.
      .catch(() => {
        if (isMounted) setIsReduced(false);
      });

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setIsReduced,
    );

    return () => {
      isMounted = false;
      subscription?.remove();
    };
  }, []);

  return isReduced;
}

/** An opacity that breathes while active, and rests at 1 otherwise. */
export function useSkeletonPulse(isActive: boolean): Animated.Value {
  const [opacity] = useState(() => new Animated.Value(1));
  const isReducedMotion = useReduceMotion();
  const isPulsing = isActive && isReducedMotion === false;
  const hasPulsed = useRef(false);

  useEffect(() => {
    if (!isPulsing && !hasPulsed.current) return;
    hasPulsed.current = true;

    const fadeTo = (toValue: number, duration = PULSE_DURATION_MS) =>
      Animated.timing(opacity, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    // The pulse ends with a fade, not setValue(1): a native fade reports where
    // it stopped a moment later, which would undo that and leave the content
    // faded. The last animation reports last, so it always ends at 1.
    const animation = isPulsing
      ? Animated.loop(Animated.sequence([fadeTo(PULSE_MIN_OPACITY), fadeTo(1)]))
      : fadeTo(1, SETTLE_DURATION_MS);
    // Animated lets go of removed views just after a commit. Starting inside
    // the commit would reach for them and throw, e.g. for the calendar days
    // that a tap on the month arrow has replaced.
    const frame = requestAnimationFrame(() => animation.start());

    return () => {
      cancelAnimationFrame(frame);
      animation.stop();
    };
  }, [isPulsing, opacity]);

  return opacity;
}

/** Tells a screen reader once each time loading starts. */
export function useLoadingAnnouncement(isActive: boolean, label = "Loading") {
  useEffect(() => {
    if (isActive) AccessibilityInfo.announceForAccessibility(label);
  }, [isActive, label]);
}

/** Puts children in skeleton mode without a wrapper view or a pulse. */
export function SkeletonMode({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  const isInsideSkeleton = useIsSkeleton();

  return (
    <SkeletonContext.Provider value={isInsideSkeleton || loading}>
      {children}
    </SkeletonContext.Provider>
  );
}

interface SkeletonScopeProps {
  loading: boolean;
  /** Take up the parent's free space, for a scope around a whole screen. */
  fill?: boolean;
  /** Layout for the scope's own box, e.g. absolute positioning. */
  className?: string;
  /** What a screen reader says while loading. */
  label?: string;
  children: React.ReactNode;
}

/**
 * Draws its children as their own skeleton while `loading`.
 *
 * There is no second layout to maintain: the real components render, with
 * sample data from constants/skeletonSamples.ts where they have none yet, and
 * paint themselves as blocks. Change a layout and its skeleton changes too.
 *
 * Build the children from ThemedText, SkeletonText, the icons in ui/Icons and
 * the shared buttons and inputs. Anything else reads useSkeletonBlock.
 *
 * The wrapper views stay mounted in both states, so nothing inside remounts or
 * loses its state when loading ends.
 */
export function SkeletonScope({
  loading,
  fill = false,
  className,
  label = "Loading",
  children,
}: SkeletonScopeProps) {
  const isInsideSkeleton = useIsSkeleton();
  // A scope inside a loading one leaves the pulse and the announcement to it.
  const isOutermost = loading && !isInsideSkeleton;
  const opacity = useSkeletonPulse(isOutermost);
  useLoadingAnnouncement(isOutermost, label);

  return (
    <View
      className={`${fill ? "flex-1" : ""} ${className ?? ""}`}
      pointerEvents={loading ? "none" : "auto"}
      accessible={isOutermost}
      accessibilityLabel={isOutermost ? label : undefined}
      accessibilityState={isOutermost ? { busy: true } : undefined}
    >
      <Animated.View
        // NativeWind does not reach Animated.View, so its layout is a style.
        style={[fill && { flex: 1 }, { opacity }]}
        accessibilityElementsHidden={loading}
        importantForAccessibility={loading ? "no-hide-descendants" : "auto"}
      >
        <SkeletonMode loading={loading}>{children}</SkeletonMode>
      </Animated.View>
    </View>
  );
}
